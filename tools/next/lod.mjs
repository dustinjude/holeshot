// Cuts the people's models down for a phone: from models/people/<id>/model.json (about 60,000 triangles, a body and a
// grafted head, a Mixamo skeleton, a few animation clips) to 25,000 and 12,000 triangles.
//
//   node tools/next/lod.mjs nico            one person
//   node tools/next/lod.mjs all             everyone under models/people/
//   --levels 25000,12000   the triangle counts     --out models/people-lod   where the results go
//   --head-err .0045 --body-err .009   how far a cut may move the surface (see HEAD_ERR below)
//
// Results go to <out>/<id>/<25k|12k>/model.json and model.bin. The textures are not copied: each result points back at the
// original's pictures (../../../people/<id>/tex0.jpg), so models/people/ is only ever read.
//
// How it keeps a face a face. Plain simplifying stops at about 27,000 triangles on these models, because their texture
// is cut into many small patches and a simplifier will not join two patches. meshoptimizer's Permissive mode does join
// them, which smears the picture where it happens. So: the patch edges on the head, neck and hands (found from the skin
// weights, not from where the model happens to stand) are marked protected and are followed, never crossed; open edges, the
// neck where the head meets the body among them, are locked so no gap can open; and the head keeps at least HEAD_SHARE of
// the triangles. A head or a body is never cut further than it can take (HEAD_ERR, BODY_ERR), so a level can come out above
// its number, and the line printed for each person says where the head was held. The skeleton, the skin weights of every kept corner and every animation clip are left exactly as they are.
import {NodeIO, Logger} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {dequantize, quantize, prune} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import {readdirSync, existsSync, mkdirSync, writeFileSync, statSync} from 'node:fs';
import {join, dirname, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = join(ROOT, 'models', 'people');
const HEAD_SHARE = .45;                 // the least share of a level's triangles the head and neck keep
const BODY_FLOOR = .35;                 // the least share of a level's triangles the body is cut to
const KEEP = /head|neck|hand/i;         // joints whose patch edges are protected
const HEAD = /head|neck/i;
const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
// How far a cut may move the surface, as a share of the model's size. Raising them lets a level reach its number on a model
// whose texture is in many small patches, at the price of smears: at .008 one head (Nico's) broke up at 5,400 triangles.
const HEAD_ERR = +(opt('--head-err') || .0045), BODY_ERR = +(opt('--body-err') || .009);
const LEVELS = (opt('--levels') || '25000,12000').split(',').map(Number).filter(n => n > 0);
const OUT = join(ROOT, opt('--out') || 'models/people-lod');
const who = args[0];
if (!who) { console.error('usage: node tools/next/lod.mjs <id|all> [--levels 25000,12000] [--out models/people-lod]'); process.exit(1); }
const ids = who === 'all' ? readdirSync(SRC).filter(d => existsSync(join(SRC, d, 'model.json'))).sort() : [who];

await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const quiet = new Logger(Logger.Verbosity.SILENT);
const tris = doc => doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
const shape = doc => { const r = doc.getRoot(); return {skins: r.listSkins().map(s => s.listJoints().map(j => j.getName()).join(',')), clips: r.listAnimations().map(a => a.getName() + ':' + a.listChannels().length)}; };

// For one primitive: which corners sit on a patch edge of the head, neck or hands (2 = protected), and how much of it
// is head. node carries the skin, so joint numbers can be turned into names.
function study(prim, skin) {
  const pos = prim.getAttribute('POSITION'), uv = prim.getAttribute('TEXCOORD_0'), jn = prim.getAttribute('JOINTS_0'), wt = prim.getAttribute('WEIGHTS_0');
  const n = pos.getCount(), P = pos.getArray(), names = skin ? skin.listJoints().map(j => j.getName()) : [];
  const keep = new Uint8Array(n); let head = 0;
  if (jn && wt) {
    const J = jn.getArray(), Wt = wt.getArray();
    for (let i = 0; i < n; i++) {
      let b = 0; for (let c = 1; c < 4; c++) if (Wt[i * 4 + c] > Wt[i * 4 + b]) b = c;
      const name = names[J[i * 4 + b]] || '';
      if (KEEP.test(name)) keep[i] = 1;
      if (HEAD.test(name)) head++;
    }
  }
  const lock = new Uint8Array(n), at = new Map();
  for (let i = 0; i < n; i++) { const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2]; const g = at.get(k); if (g) g.push(i); else at.set(k, [i]); }
  let prot = 0;
  for (const g of at.values()) if (g.length > 1 && uv) {
    const u0 = uv.getElement(g[0], []); let seam = false;
    for (let q = 1; q < g.length && !seam; q++) { const u = uv.getElement(g[q], []); seam = Math.abs(u[0] - u0[0]) > 1e-5 || Math.abs(u[1] - u0[1]) > 1e-5; }
    if (seam) for (const i of g) if (keep[i]) { lock[i] = 2; prot++; }
  }
  return {n, lock, prot, headShare: n ? head / n : 0};
}
// Works out a cut of one primitive to about target triangles without changing it: the kept corners and how far the
// surface moved (meshoptimizer's error, as a share of the model's size).
function reduce(prim, lock, target) {
  const pos = prim.getAttribute('POSITION'), nrm = prim.getAttribute('NORMAL'), uv = prim.getAttribute('TEXCOORD_0'), n = pos.getCount();
  const P = new Float32Array(pos.getArray()), idx = new Uint32Array(prim.getIndices().getArray());
  if (idx.length / 3 <= target) return {ni: idx, err: 0};
  const att = new Float32Array(n * 5), a = [], b = [];
  for (let i = 0; i < n; i++) { if (nrm) nrm.getElement(i, a); else a[0] = a[1] = a[2] = 0; if (uv) uv.getElement(i, b); else b[0] = b[1] = 0; att.set([a[0], a[1], a[2], b[0], b[1]], i * 5); }
  const [ni, err] = MeshoptSimplifier.simplifyWithAttributes(idx, P, 3, att, 5, [.3, .3, .3, 1, 1], lock, Math.floor(target) * 3, 1, ['Permissive', 'LockBorder']);
  return {ni, err};
}
// A cut that stays under maxErr: the target is raised a quarter at a time until the surface moves no more than that, or
// the primitive is left whole. A head whose texture is cut into very many patches cannot go as low as one that is not.
function gentle(prim, lock, target, maxErr) {
  const all = prim.getIndices().getCount() / 3;
  for (let t = target; ; t *= 1.25) { const r = reduce(prim, lock, t); if (r.err <= maxErr || t >= all) return r; }
}
function apply(doc, prim, ni) {
  const n = prim.getAttribute('POSITION').getCount();
  const map = new Int32Array(n).fill(-1); let k = 0; for (const v of ni) if (map[v] < 0) map[v] = k++;
  for (const sem of prim.listSemantics()) {
    const s = prim.getAttribute(sem), sz = s.getElementSize(), from = s.getArray(), to = new from.constructor(k * sz);
    for (let v = 0; v < n; v++) if (map[v] >= 0) for (let c = 0; c < sz; c++) to[map[v] * sz + c] = from[v * sz + c];
    prim.setAttribute(sem, doc.createAccessor().setType(s.getType()).setArray(to).setNormalized(s.getNormalized()).setBuffer(s.getBuffer()));
  }
  const nidx = new Uint32Array(ni.length); for (let i = 0; i < ni.length; i++) nidx[i] = map[ni[i]];
  prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(nidx).setBuffer(prim.getIndices().getBuffer()));
  return ni.length / 3;
}

let bad = 0;
for (const id of ids) {
  const file = join(SRC, id, 'model.json');
  if (!existsSync(file)) { console.error(id + ': no models/people/' + id + '/model.json'); bad++; continue; }
  const src = await io.read(file), was = shape(src), from = tris(src);
  const line = [id.padEnd(12), String(from).padStart(6) + ' tris'];
  for (const level of LEVELS) {
    const doc = await io.read(file); doc.setLogger(quiet);
    await doc.transform(dequantize());
    // every primitive with the skin of the node that draws it
    const parts = [];
    for (const node of doc.getRoot().listNodes()) { const m = node.getMesh(); if (m) for (const p of m.listPrimitives()) if (!parts.some(x => x.prim === p)) parts.push({prim: p, skin: node.getSkin()}); }
    for (const x of parts) Object.assign(x, study(x.prim, x.skin), {tris: x.prim.getIndices().getCount() / 3});
    const total = parts.reduce((s, x) => s + x.tris, 0), heads = parts.filter(x => x.headShare > .5), rest = parts.filter(x => x.headShare <= .5);
    const headT = heads.reduce((s, x) => s + x.tris, 0), restT = total - headT;
    // the head keeps its share of the triangles or HEAD_SHARE of the level, whichever is more, and never more than it has
    const headGoal = heads.length && rest.length ? Math.min(headT, Math.max(level * headT / total, level * HEAD_SHARE)) : level * headT / total;
    // the head first, held to what it can take; the body then gets what is left of the level, with a floor of its own
    let got = 0, headGot = 0, held = false;
    for (const x of heads) { const r = gentle(x.prim, x.lock, headGoal * x.tris / headT, HEAD_ERR); if (r.ni.length / 3 > headGoal * x.tris / headT * 1.05) held = true; headGot += apply(doc, x.prim, r.ni); }
    const bodyGoal = Math.max(level - headGot, level * BODY_FLOOR);
    got = headGot;
    for (const x of rest) got += apply(doc, x.prim, gentle(x.prim, x.lock, bodyGoal * x.tris / restT, BODY_ERR).ni);
    await doc.transform(prune(), quantize());
    const now = shape(doc), same = JSON.stringify(now) === JSON.stringify(was);
    const dir = join(OUT, id, Math.round(level / 1000) + 'k'); mkdirSync(dir, {recursive: true});
    const {json, resources} = await io.writeJSON(doc, {basename: 'model'});
    const back = relative(dir, join(SRC, id)).split('\\').join('/');
    for (const im of json.images || []) im.uri = back + '/' + im.uri;        // the original's pictures, not copies
    for (const [name, data] of Object.entries(resources)) if (/\.bin$/.test(name)) writeFileSync(join(dir, name), data);
    writeFileSync(join(dir, 'model.json'), JSON.stringify(json));
    const kb = Math.round((statSync(join(dir, 'model.json')).size + statSync(join(dir, 'model.bin')).size) / 1024);
    if (!same) bad++;
    line.push(`${Math.round(level / 1000)}k: ${got} tris, ${kb} KB, ${parts.reduce((s, x) => s + x.prot, 0)} protected` + (held ? ', head held at ' + headGot : '') + (same ? '' : '  SKELETON OR CLIPS CHANGED'));
  }
  line.push(`${was.skins.length} skins of ${was.skins[0] ? was.skins[0].split(',').length : 0} joints, ${was.clips.length} clips kept`);
  console.log(line.join(' | '));
}
if (bad) { console.error(bad + ' problem(s)'); process.exit(1); }
