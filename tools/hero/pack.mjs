// Turns the exported man (hero.gltf, hero.bin and his PNG textures) into the form the game loads:
// models/people/<id>/model.json, model.bin and tex0... Colour stays at 2048 px, detail maps go to 1024, the geometry is quantized.
//
//   node tools/hero/pack.mjs <folder with hero.gltf> <folder with the textures> <id>
import {readFileSync, writeFileSync, mkdirSync, rmSync, statSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {quantize, reorder, resample} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';

const [gl, texDir, id] = process.argv.slice(2);
if (!id || !/^[a-z0-9-]+$/.test(id)) { console.error('usage: node tools/hero/pack.mjs <gltf folder> <texture folder> <id>'); process.exit(1); }
const dest = join(dirname(fileURLToPath(import.meta.url)), '../../models/people', id);
rmSync(dest, {recursive: true, force: true}); mkdirSync(dest, {recursive: true});

// roughness of the parts that have no map of their own
const FLAT = {'eye_rm.png': 40, 'num_rm.png': 158, 'hair_rm.png': 140};
const j = JSON.parse(readFileSync(join(gl, 'hero.gltf'), 'utf8'));
const files = [];
for (const [k, im] of j.images.entries()) {
  const f = im.uri; let s, ext = 'jpg';
  if (FLAT[f]) s = sharp({create: {width: 8, height: 8, channels: 3, background: {r: 255, g: FLAT[f], b: 0}}}).jpeg({quality: 95, chromaSubsampling: '4:4:4'});
  else if (f === 'hair.png') { s = sharp(join(texDir, f)).png({compressionLevel: 9, effort: 10}); ext = 'png'; }
  else if (/_nrm/.test(f)) s = sharp(join(texDir, f)).removeAlpha().resize(1024, 1024, {kernel: 'lanczos3'}).jpeg({quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true});
  else if (/_rm/.test(f)) s = sharp(join(texDir, f)).removeAlpha().resize(1024, 1024).jpeg({quality: 82, chromaSubsampling: '4:4:4', mozjpeg: true});
  else s = sharp(join(texDir, f)).removeAlpha().jpeg({quality: 87, chromaSubsampling: '4:4:4', mozjpeg: true});
  const out = `tex${k}.${ext}`; await s.toFile(join(dest, out)); files.push(out);
}
// geometry alone through gltf-transform; the pictures are put back by name afterwards
const px = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
j.images.forEach((im, k) => { im.uri = px; im.name = String(k); });
j.buffers[0].uri = 'data:application/octet-stream;base64,' + readFileSync(join(gl, 'hero.bin')).toString('base64');
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.readJSON({json: j, resources: {}});
await doc.transform(resample({tolerance: 1e-4}), reorder({encoder: MeshoptEncoder, target: 'performance'}), quantize({quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14, quantizeColor: 8, quantizeWeight: 8}));
const {json, resources} = await io.writeJSON(doc);
const bin = Object.entries(resources).find(([k]) => k.endsWith('.bin'))[1];
json.buffers = [{uri: 'model.bin', byteLength: bin.byteLength}];
json.images = json.images.map(im => ({uri: files[+im.name]}));
writeFileSync(join(dest, 'model.bin'), bin); writeFileSync(join(dest, 'model.json'), JSON.stringify(json));
const tris = json.meshes.flatMap(m => m.primitives).reduce((a, p) => a + json.accessors[p.indices].count / 3, 0);
console.log(id, tris, 'triangles', (readdirSync(dest).reduce((a, f) => a + statSync(join(dest, f)).size, 0) / 1e6).toFixed(2), 'MB', readdirSync(dest).map(f => f + ' ' + (statSync(join(dest, f)).size / 1024 | 0) + 'K').join(', '));
