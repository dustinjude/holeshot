// Squeezes a .glb with meshopt: node pack.mjs in.glb out.glb [bits for a slope, 10] [bits for a place, 15]
import { statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const d = await io.read(process.argv[2]);
await d.transform(reorder({ encoder: MeshoptEncoder, target: 'performance' }),
  quantize({ quantizePosition: Number(process.argv[5] ?? 15), quantizeNormal: Number(process.argv[4] ?? 10), quantizeTexcoord: 13, quantizeGeneric: 12, quantizationVolume: 'scene' }));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(process.argv[3], d); console.log(process.argv[3], statSync(process.argv[3]).size);
