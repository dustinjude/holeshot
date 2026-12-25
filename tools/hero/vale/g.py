# A plain model file for looking at pieces in the game's renderer
import json,os,shutil,numpy as np
def write(folder,prims):
    os.makedirs(folder,exist_ok=True); B=bytearray(); J=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0)],meshes=[dict(primitives=[])],accessors=[],bufferViews=[],buffers=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987)],animations=[])
    def acc(a,ct,ty,mm=False,norm=False):
        a=np.ascontiguousarray(a)
        while len(B)%4: B.append(0)
        J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes)); B.extend(a.tobytes()); r=dict(bufferView=len(J['bufferViews'])-1,componentType=ct,count=len(a),type=ty)
        if norm: r['normalized']=True
        if mm: r['min']=a.min(0).tolist(); r['max']=a.max(0).tolist()
        J['accessors'].append(r); return len(J['accessors'])-1
    def tex(p):
        n=os.path.basename(p); shutil.copy(p,os.path.join(folder,n)) if os.path.abspath(p)!=os.path.abspath(os.path.join(folder,n)) else 0; J['images'].append(dict(uri=n)); J['textures'].append(dict(sampler=0,source=len(J['images'])-1)); return dict(index=len(J['textures'])-1)
    for q in prims:
        at=dict(POSITION=acc(q['P'].astype(np.float32),5126,'VEC3',True),NORMAL=acc(q['N'].astype(np.float32),5126,'VEC3'))
        if 'UV' in q: at['TEXCOORD_0']=acc(q['UV'].astype(np.float32),5126,'VEC2')
        if 'C' in q: at['COLOR_0']=acc(np.c_[np.round(np.clip(q['C'],0,1)*255),np.full(len(q['C']),255)].astype(np.uint8),5121,'VEC4',norm=True)
        pb=dict(metallicFactor=0,roughnessFactor=q.get('rough',.6),baseColorFactor=list(q.get('color',(1,1,1)))+[1]); m=dict(name=q['name'],pbrMetallicRoughness=pb)
        if q.get('tex'): pb['baseColorTexture']=tex(q['tex'])
        if q.get('orm'): pb['metallicRoughnessTexture']=tex(q['orm']); pb['metallicFactor']=1; pb['roughnessFactor']=1
        if q.get('nrm'): m['normalTexture']=tex(q['nrm'])
        if q.get('cut'): m.update(alphaMode='MASK',alphaCutoff=q['cut'])
        if q.get('double'): m['doubleSided']=True
        J['materials'].append(m); J['meshes'][0]['primitives'].append(dict(attributes=at,indices=acc(q['I'].ravel().astype(np.uint32),5125,'SCALAR'),material=len(J['materials'])-1))
    open(folder+'/model.bin','wb').write(B); J['buffers']=[dict(uri='model.bin',byteLength=len(B))]; [J.pop(k) for k in ('textures','images','animations') if not J[k]]; json.dump(J,open(folder+'/model.json','w'))
