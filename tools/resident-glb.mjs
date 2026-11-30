import {residentModel} from '../src/vegas/models.mjs';

export function residentGlb(person){
  const positions=[],colors=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const {points,color} of residentModel(person.look).faces){
    const linear=color.slice(1).match(/../g).map(hex=>{const channel=parseInt(hex,16)/255;return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;});
    for(let corner=1;corner<points.length-1;corner++)for(const point of [points[0],points[corner],points[corner+1]]){
      point.forEach((component,axis)=>{const value=Math.fround(component/100);positions.push(value);min[axis]=Math.min(min[axis],value);max[axis]=Math.max(max[axis],value);});colors.push(...linear);
    }
  }
  const bytes=positions.length*4,count=positions.length/3;
  const doc={asset:{version:'2.0',generator:'The Velvet Mile'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:person.n}],meshes:[{name:person.n,primitives:[{attributes:{POSITION:0,COLOR_0:1},material:0}]}],materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}}],buffers:[{byteLength:bytes*2}],bufferViews:[0,bytes].map(byteOffset=>({buffer:0,byteOffset,byteLength:bytes,target:34962})),accessors:[{bufferView:0,componentType:5126,count,type:'VEC3',min,max},{bufferView:1,componentType:5126,count,type:'VEC3'}]};
  const json=Buffer.from(JSON.stringify(doc)),jsonLength=Math.ceil(json.length/4)*4,offset=20+jsonLength,total=offset+8+bytes*2,output=Buffer.alloc(total);
  output.write('glTF');output.writeUInt32LE(2,4);output.writeUInt32LE(total,8);output.writeUInt32LE(jsonLength,12);output.write('JSON',16);output.fill(32,20,offset);json.copy(output,20);
  output.writeUInt32LE(bytes*2,offset);output.write('BIN\0',offset+4);Buffer.from(Float32Array.from(positions).buffer).copy(output,offset+8);Buffer.from(Float32Array.from(colors).buffer).copy(output,offset+8+bytes);return output;
}
