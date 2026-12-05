// Simplifies a skinned glTF to a target triangle count with meshoptimizer's Permissive mode (collapses across UV seams,
// which stop the plain `gltf-transform simplify` at ~27k on this model), then drops unused vertices. Skin, joints, weights
// and animations are untouched: kept vertices keep their own JOINTS_0/WEIGHTS_0.
import {NodeIO} from '@gltf-transform/core';
import {MeshoptSimplifier} from 'meshoptimizer';
const [,,inp,out,tris,mode]=process.argv;
await MeshoptSimplifier.ready;
const io=new NodeIO(), doc=await io.read(inp);
for(const mesh of doc.getRoot().listMeshes()) for(const prim of mesh.listPrimitives()){
  const pos=prim.getAttribute('POSITION'), nrm=prim.getAttribute('NORMAL'), uv=prim.getAttribute('TEXCOORD_0'), n=pos.getCount();
  const P=new Float32Array(pos.getArray()), idx=new Uint32Array(prim.getIndices().getArray());
  const att=new Float32Array(n*5); for(let i=0;i<n;i++){const a=nrm.getElement(i,[]),b=uv.getElement(i,[]); att.set([a[0],a[1],a[2],b[0],b[1]],i*5);}
  const target=Math.floor(+tris)*3;
  // 'protect': tag UV-seam vertices (same position as another vertex with different UV) with 2, so Permissive collapses
  // along seams but not across them; 'head': the same, only above shoulder height (y > 1.45) and for hands (|x| > .55)
  let lock=null;
  if(mode){ lock=new Uint8Array(n); const key=new Map();
    for(let i=0;i<n;i++){const k=P[i*3].toFixed(5)+','+P[i*3+1].toFixed(5)+','+P[i*3+2].toFixed(5); if(!key.has(k)) key.set(k,[]); key.get(k).push(i);}
    for(const g of key.values()) if(g.length>1) for(const i of g){ if(mode==='head'&&!(P[i*3+1]>1.45||Math.abs(P[i*3])>.55)) continue; lock[i]=2; }
    console.log('protected',lock.reduce((a,b)=>a+(b?1:0),0)); }
  const [ni,err]=MeshoptSimplifier.simplifyWithAttributes(idx,P,3,att,5,[.3,.3,.3,1,1],lock,target,1,['Permissive']);
  // compact: renumber kept vertices, rewrite every attribute
  const map=new Int32Array(n).fill(-1); let k=0; for(const v of ni) if(map[v]<0) map[v]=k++;
  for(const sem of prim.listSemantics()){
    const a=prim.getAttribute(sem), sz=a.getElementSize(), src=a.getArray(), dst=new src.constructor(k*sz);
    for(let v=0;v<n;v++) if(map[v]>=0) for(let c=0;c<sz;c++) dst[map[v]*sz+c]=src[v*sz+c];
    prim.setAttribute(sem,doc.createAccessor().setType(a.getType()).setArray(dst).setNormalized(a.getNormalized()).setBuffer(a.getBuffer()));
  }
  const nidx=new Uint32Array(ni.length); for(let i=0;i<ni.length;i++) nidx[i]=map[ni[i]];
  prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(nidx).setBuffer(prim.getIndices().getBuffer()));
  console.log(out,'tris',ni.length/3,'verts',k,'error',err.toFixed(4));
}
await io.write(out,doc);
