# Luana on the game's skeleton, with the clips of her present model. ../hero/ve/bin/python exportv.py -> gl/hero.gltf, hero.bin
import sys,os,json,collections; HS=os.path.abspath('../hero/scripts'); sys.path.insert(0,HS); import numpy as np, rig; from scipy import ndimage as nd; from scipy.spatial.transform import Rotation as Ro
rig.SRC='/home/user/holeshot/models/people/vale/model.json'; nz=rig.nz; UP=np.array([0,.0085,0]); z=np.load('w/prims.npz'); names=[str(x) for x in z['names']]; J={k[2:]:z[k]+UP for k in z.files if k.startswith('J_')}
np.savez('w/joints.npz',**{k:rig.RX.T@v-np.array([0,0,rig.LIFT]) for k,v in J.items()}); s=rig.Src(); T=rig.Tgt('w',s); TIP=np.radians(9.); T.Rb['Head']=rig.rot([1,0,0],-TIP)@T.Rb['Head']; T.off={k:(T.Rb[rig.PARENT[k]].T@(T.p[k]-T.p[rig.PARENT[k]]) if k in rig.PARENT else T.p[k]) for k in rig.ORDER}   # her chin sits lower than the old model's
print('joints back mm',max(np.linalg.norm(T.p[k]-J[k]) for k in J if k in T.p)*1000)
parts=collections.OrderedDict()
for k in z.files:
    if '|' in k: n,mat,a=k.split('|'); parts.setdefault(n,{'mat':mat})[a]=z[k]
for p in parts.values(): p['P']=p['P']+UP
# soft contact shade
import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
AV=[];AF=[];b=0
for n in ('skin','body','kit'): p=parts[n]; AV+=p['P'].tolist(); AF+=(p['I']+b).tolist(); b+=len(p['P'])
bv=BVHTree.FromPolygons(AV,AF); K=26; u=(np.arange(K)+.5)/K; ph=np.pi*(1+5**.5)*np.arange(K); D=np.c_[np.sqrt(u)*np.cos(ph),np.sqrt(u)*np.sin(ph),np.sqrt(1-u)]
for n,amt in (('skin',.62),('body',.55),('kit',.70)):
    p=parts[n]; key=np.round(p['P']*2e4).astype(np.int64); _,f,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); a=np.zeros(len(f)); N=np.zeros((len(f),3)); np.add.at(N,inv,p['N']); N=nz(N+1e-12)
    for i,(q,nn) in enumerate(zip(p['P'][f],N)):
        a0=np.array([1.,0,0]) if abs(nn[0])<.8 else np.array([0,1.,0]); t=np.cross(nn,a0); t/=np.linalg.norm(t); bb=np.cross(nn,t); o=Vector(q+nn*.002); h=0
        for x in D@np.array([t,bb,nn]):
            r=bv.ray_cast(o,Vector(x),.14)
            if r[0] is not None: h+=1-r[3]/.14
        a[i]=h/K
    I=inv[p['I']]; E=np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]
    for _ in range(4): q=np.zeros(len(a)); c=np.zeros(len(a)); np.add.at(q,E[:,0],a[E[:,1]]); np.add.at(q,E[:,1],a[E[:,0]]); np.add.at(c,E.ravel(),1); a=.5*a+.5*q/np.maximum(c,1)
    a=np.clip(1-amt*a,.3,1)[inv]; w=0 if n=='kit' else 1; p['C']=np.stack([a**(1-.25*w),a**(1+.06*w),a**(1+.10*w)],1); print(n,'shade',np.percentile(a,[1,50]).round(2),len(f))
# hips height so that her soles meet the ground where the old model's did
g=s.g; j=g.j; pr=j['meshes'][0]['primitives'][0]; at=pr['attributes']; ji0=g.acc(at['JOINTS_0']).astype(int); wt=g.acc(at['WEIGHTS_0']); P=g.acc(at['POSITION']); ib0=g.acc(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); jn=[s.name[i] for i in s.joints]; ft=np.isin(np.array(jn)[ji0[:,0]],['LeftFoot','RightFoot','LeftToeBase','RightToeBase']); P=np.c_[P[ft],np.ones(ft.sum())]; ji0=ji0[ft]; wt=wt[ft]; kp=parts['kit']; so=kp['P'][:,1]<.02; V=kp['P'][so]; wi,wv=rig.four(kp['W'][so]); print('sole height',V[:,1].min().round(4),'source foot points',len(P)); hips={}
step=max(1,len(P)//1500); P,ji0,wt=P[::step],ji0[::step],wt[::step]
for c in s.clips:
    t_=np.unique(np.concatenate([x[0] for v in s.clips[c].values() for kk,x in v.items() if kk=='rotation' or kk=='translation'])); H=[];lo=[];r0=[]
    for tt in t_:
        R,Pw=s.at(c,tt); r,p=T.pose(R,Pw['Hips']); M=np.array([np.r_[np.c_[R[n],Pw[n]],[[0,0,0,1]]]@ib0[i] for i,n in enumerate(jn)]); a=((np.einsum('vkij,vj->vki',M[ji0],P)[:,:,:3]*wt[:,:,None]).sum(1))[:,1].min(); mm=T.mats(r,p); A=np.array([mm[n][0] for n in names]); B_=np.array([mm[n][1] for n in names]); b=((np.einsum('vkij,vj->vki',A[wi],V)+B_[wi])*wv[:,:,None]).sum(1)[:,1].min(); h=Pw['Hips'].copy(); h[1]+=a-b; H.append(h); lo.append(a); r0.append(a-b)
    H=np.array(H); 
    if len(t_)>12: H[:,1]=nd.gaussian_filter1d(H[:,1],1.,mode='wrap')
    H[:,1]-=np.percentile(lo,5) if 'Run' not in c else np.min(lo); hips[c]=(t_,H); print(c,len(t_),'keys; lowest sole mm %.0f..%.0f'%(min(lo)*1000,max(lo)*1000),'hips moved mm %.0f..%.0f'%(min(r0)*1000,max(r0)*1000))
B=bytearray(); J_=dict(asset=dict(version='2.0',generator='tools/hero'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[dict(name='Luana',primitives=[])],skins=[],animations=[],accessors=[],bufferViews=[],buffers=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)])
def acc(a,ct,ty,tg=None,mm=False,norm=False):
    a=np.ascontiguousarray(a)
    while len(B)%4: B.append(0)
    v=dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes); v.update(dict(target=tg) if tg else {}); B.extend(a.tobytes()); J_['bufferViews'].append(v); r=dict(bufferView=len(J_['bufferViews'])-1,componentType=ct,count=len(a),type=ty)
    if norm: r['normalized']=True
    if mm: r['min']=np.atleast_1d(a.min(0)).tolist(); r['max']=np.atleast_1d(a.max(0)).tolist()
    J_['accessors'].append(r); return len(J_['accessors'])-1
def tex(f): J_['images'].append(dict(uri=f)); J_['textures'].append(dict(sampler=0,source=len(J_['images'])-1)); return dict(index=len(J_['textures'])-1)
MT=dict(skin=('skin.png',None,'skin_rm.png'),body=('body.png','body_nrm.png','skin_rm.png'),eyes=('eye.png',None,'eye_rm.png'),kit=('kit.png','kit_nrm.png','kit_rm.png'),hair=('hair.png','hair_nrm.png','strand_rm.png')); bone=['Hips']+[b for b in rig.ORDER if b!='Hips']; bi={b:i for i,b in enumerate(bone)}; mp=np.array([bi[n] for n in names]); tot=0
for mat in MT:
    L=[p for p in parts.values() if p['mat']==mat]; ba=0; X=[]; I=[]
    for p in L: X.append([p[k] for k in ('P','N','UV','C','W')]); I.append(p['I']+ba); ba+=len(p['P'])
    P,N,U,C,w=[np.concatenate([x[i] for x in X]) for i in range(5)]; U=np.clip(U,0,1); I=np.concatenate(I); N=nz(N+1e-20); wi,wv=rig.four(w); wi=mp[wi]; wi[wv==0]=0; q=np.round(wv*255).astype(int); q[np.arange(len(q)),q.argmax(1)]+=255-q.sum(1); C8=np.round(np.clip(C,0,1)*255).astype(int); key=np.c_[np.round(P*1e5),np.round(N*400),np.round(U*16384),C8,wi,q].astype(np.int64); _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); I=inv.ravel()[I]; I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]; a_,n_,r_=MT[mat]; m=dict(name=mat,pbrMetallicRoughness=dict(baseColorTexture=tex(a_),metallicRoughnessTexture=tex(r_),metallicFactor=1.,roughnessFactor=1.))
    if n_: m['normalTexture']=tex(n_)
    if mat=='hair': m.update(alphaMode='MASK',alphaCutoff=.40,doubleSided=True)
    if mat=='kit': m['doubleSided']=True
    J_['materials'].append(m); at=dict(POSITION=acc(P[first].astype(np.float32),5126,'VEC3',34962,True),NORMAL=acc(N[first].astype(np.float32),5126,'VEC3',34962),TEXCOORD_0=acc(U[first].astype(np.float32),5126,'VEC2',34962),COLOR_0=acc(np.c_[C8[first],np.full(len(first),255)].astype(np.uint8),5121,'VEC4',34962,norm=True),JOINTS_0=acc(wi[first].astype(np.uint8),5121,'VEC4',34962),WEIGHTS_0=acc(q[first].astype(np.uint8),5121,'VEC4',34962,norm=True)); J_['meshes'][0]['primitives'].append(dict(attributes=at,indices=acc(I.ravel().astype(np.uint32),5125,'SCALAR',34963),material=len(J_['materials'])-1)); tot+=len(I); print(mat,len(first),'points',len(I),'triangles')
print('total',tot); qt=lambda R:Ro.from_matrix(R).as_quat(); N0=J_['nodes']; A=s.arm
for b in bone:
    if b=='Hips': R=A.T@T.Rb[b]; t=A.T@T.p[b]
    else: q=rig.PARENT[b]; R=T.curl[b] if b in T.curl else T.Rb[q].T@T.Rb[b]; t=T.off[b]
    N0.append(dict(name='mixamorig:'+b if b!='headfront' else b,rotation=qt(R).tolist(),translation=t.tolist()))
for b in bone:
    if b!='Hips': N0[bi[rig.PARENT[b]]].setdefault('children',[]).append(bi[b])
N0.append(dict(name='Luana',mesh=0,skin=0)); N0.append(dict(name='Armature',rotation=qt(A).tolist(),children=[len(N0)-1,0])); J_['scenes'][0]['nodes']=[len(N0)-1]; ib=[]
for b in bone: M=np.eye(4); M[:3,:3]=T.Rb[b]; M[:3,3]=T.p[b]; ib.append(np.linalg.inv(M).T.ravel())
J_['skins'].append(dict(inverseBindMatrices=acc(np.array(ib,np.float32),5126,'MAT4'),joints=list(range(len(bone))),skeleton=0))
for c,tr in s.clips.items():
    a=dict(name=c,samplers=[],channels=[]); tm={}
    def key(t):
        h=t.astype(np.float32).tobytes()
        if h not in tm: tm[h]=acc(t.astype(np.float32),5126,'SCALAR',mm=True); J_['accessors'][tm[h]].update(min=[float(t.min())],max=[float(t.max())])
        return tm[h]
    for b,ch in tr.items():
        if 'rotation' not in ch or b in ('HeadTop_End','headfront') or b.endswith('Middle4') or b.endswith('Toe_End'): continue
        t,v,ip=ch['rotation']; v=v/np.linalg.norm(v,axis=1)[:,None]
        for i in range(1,len(v)):
            if v[i]@v[i-1]<0: v[i]=-v[i]
        a['samplers'].append(dict(input=key(t),output=acc(np.round(np.clip(v,-1,1)*32767).astype(np.int16),5122,'VEC4',norm=True),interpolation='LINEAR')); a['channels'].append(dict(sampler=len(a['samplers'])-1,target=dict(node=bi[b],path='rotation')))
    t,h=hips[c]; a['samplers'].append(dict(input=key(t),output=acc((h@A).astype(np.float32),5126,'VEC3'),interpolation='LINEAR')); a['channels'].append(dict(sampler=len(a['samplers'])-1,target=dict(node=0,path='translation'))); J_['animations'].append(a)
while len(B)%4: B.append(0)
os.makedirs('gl',exist_ok=True); J_['buffers']=[dict(uri='hero.bin',byteLength=len(B))]; open('gl/hero.bin','wb').write(B); json.dump(J_,open('gl/hero.gltf','w'))
