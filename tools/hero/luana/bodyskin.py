# Skin for arms, hands, middle, legs and feet: only what the clothes leave bare. python bodyskin.py <man.npz> -> w/bodyskin.npz, w/body_base.png, w/body_nrm.png
import sys; sys.path.insert(0,'lib'); import numpy as np; from ras import *; from noise3 import vn,fbm,ss; from PIL import Image; from scipy import ndimage as nd; from scipy.spatial import cKDTree; from headlib import samp,grow
S=2048; nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9); m=np.load(sys.argv[1]); B=m['body'].astype(float); Q=m['Q1']; J={k[2:]:m[k] for k in m.files if k.startswith('J_')}; b=np.load('../hero/w/bs.npz'); isl=np.load('../hero/w/isl.npy'); sk=np.load('../hero/w/skin.npz'); kit=np.load('w/kit.npz')
ps,pv,uv=b['ps'],b['pv'],b['uv']; F0=np.stack([pv[ps+i] for i in range(4)],1); U0=np.stack([uv[ps+i] for i in range(4)],1).astype(float); print('same faces as the body',sorted(map(tuple,np.sort(F0,1).tolist()))==sorted(map(tuple,np.sort(Q,1).tolist())))
# covered: well inside the edge of the top or the shorts
nms=[str(x) for x in kit['names']]; hide=np.zeros(len(B),bool)
arm_=m['W'][:,[i for i,q in enumerate(m['names']) if 'Arm' in str(q) or 'Hand' in str(q)]].sum(1); hide|=(B[:,1]>.668)&(B[:,1]<1.12)&(arm_<.3)
for g in ('top',):
    F=kit['F'][kit['part']==nms.index(g)]; u=np.unique(F); e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; k_,c=np.unique(np.sort(e,1),axis=0,return_counts=True); rim=np.unique(k_[c==1]); d,_=cKDTree(kit['V'][u]).query(B); r,_=cKDTree(kit['V'][rim]).query(B); hide|=(d<.035)&(r>.024)&(r>d)
hide&=(arm_<.45); keep=m['keep']; ok=keep[F0].any(1)&~hide[F0].all(1); fi=np.where(ok)[0]; print('bare faces',len(fi),'of',len(F0)); I=isl[fi]; U=U0[fi].copy(); U[...,1]%=2
# lay the pieces out on shelves, all at nearly the same scale; right side shares the left's
X=B[F0[fi]]; ids=np.unique(I); info={}; 
for i in ids:
    q=I==i; x=X[q]; a3=np.linalg.norm(np.cross(x[:,2]-x[:,0],x[:,3]-x[:,1]),axis=1).sum()/2; u=U[q]; d1,d2=u[:,2]-u[:,0],u[:,3]-u[:,1]; a2=np.abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]).sum()/2; info[i]=[100*np.sqrt(a3/a2),x.reshape(-1,3).mean(0),a3*1e4]
same={}
for i in ids:
    if info[i][1][0]<-.01:
        for j in ids:
            if info[j][1][0]>.01 and np.linalg.norm(info[i][1]*[-1,1,1]-info[j][1])<.012 and abs(info[i][2]-info[j][2])<.06*info[j][2]+2: same[i]=j
print('pieces',len(ids),'shared',len(same)); NU=np.zeros_like(U); box={}
for i in ids:
    if i in same: continue
    q=np.isin(I,[i]+[a for a,c in same.items() if c==i]); u=U[q]*info[i][0]; hand=np.linalg.norm(info[i][1]*[1,1,1]-J['LeftHandMiddle1'])<.10; sc=1.5 if hand else 1.; lo=u.reshape(-1,2).min(0); u=(u-lo)*sc; wh=u.reshape(-1,2).max(0)
    if wh[1]>wh[0]*1.0 and wh[1]>30: u=np.stack([u[...,1],wh[0]-u[...,0]],-1); wh=wh[::-1]
    box[i]=(q,u,wh)
def pack(pc):
    x=y=6; sh=0; pos={}
    for i in sorted(box,key=lambda i:-box[i][2][1]):
        w,h=box[i][2]*pc; 
        if x+w>S-6: x=6; y+=sh+12; sh=0
        if w>S-12: return None
        pos[i]=(x,y); x+=w+12; sh=max(sh,h)
    return pos if y+sh<S-6 else None
pc=60.
while pack(pc) is None: pc*=.98
print('pixels a cm %.1f'%pc)
for i,(x,y) in pack(pc).items(): q,u,wh=box[i]; NU[q]=np.stack([x+u[...,0]*pc,y+(wh[1]-u[...,1])*pc],-1)
T4=np.array([[0,1,2],[0,2,3]]); T=F0[fi][:,T4].reshape(-1,3); TU=NU[:,T4].reshape(-1,3,2); drawn=np.repeat(~np.isin(I,list(same)),2); fid=np.where(drawn)[0]; Pr=TU[drawn].reshape(-1,2); ix,bc=raster(np.c_[Pr,np.ones(len(Pr))].astype(np.float32),np.arange(len(Pr)).reshape(-1,3),S,S)[:2]; mk=ix>=0; at=lambda A:np.einsum('ij,ijk->ik',bc[mk],A[ix[mk]]); p=at(B[T[drawn]]); bT,_=tris(Q); Nv=normals(B,bT); nn=nz(at(Nv[T[drawn]])); lf=np.where(p[:,0]<0,-1,1); a=p*np.c_[lf,np.ones((len(p),2))]
# old sculpted detail for hands and feet, found through the first character's own sheet
st=np.r_[0,np.cumsum(sk['n'])]; row=-np.ones(len(ps),int); row[sk['fi']]=np.arange(len(sk['fi'])); OU=np.full((len(fi),4,2),-1.)
for q,f in enumerate(fi):
    r=row[f]
    if r>=0:
        vv=sk['vs'][sk['f'][st[r]:st[r+1]]]; w=sk['uv'][st[r]:st[r+1]]; d={int(v):w[j] for j,v in enumerate(vv)}
        if all(int(v) in d for v in F0[f]): OU[q]=[d[int(v)] for v in F0[f]]
TO=OU[:,T4].reshape(-1,3,2)[drawn]; full=(TO.min((1,2))>=0); o=at(TO); has=full[ix[mk]]; cv=np.load('../hero/w/skincurv.npz'); get=lambda A:np.where(has,samp(A[...,None].astype(np.float32),o[:,0]*2048,(1-o[:,1])*2048)[:,0],0); fine,mid,wide=get(cv['fine']),get(cv['mid']),get(cv['wide']); nail=get(np.load('../hero/w/nail.npy').astype(np.float32)); WR,EL,KN,AN=J['LeftHand'],J['LeftForeArm'],J['LeftLeg'],J['LeftFoot']; hd=nz(J['LeftHandMiddle1']-WR); onh=ss(-.01,.03,(a-WR)@hd)*ss(.30,.24,np.linalg.norm(a-WR,axis=1)); onf=ss(.12,.07,a[:,1]); det=np.maximum(onh,onf); soft=.18+.62*det
tone=np.load('w/tone.npy').astype(float).reshape(3)/255; lum=1+.022*fbm(p,.07,1,3)+.018*fbm(p,.012,2,3)+.020*vn(p,.0014,3); red=.022*fbm(p,.05,4,2)+.016*fbm(p,.009,6,2); C=tone*lum[:,None]*(1+red[:,None]*np.array([.6,-.5,-.6])); fr=np.clip(vn(p,.0060,77)-1.12,0,.3)/.3; C*=1-.16*fr[:,None]*np.array([.6,1,1]); C*=1-(np.clip(-wide/.003,0,1)*soft)[:,None]*np.array([.07,.12,.14]); C*=1-(np.clip(-fine/45,0,1)*soft)[:,None]*np.array([.13,.21,.23])
PK,IN=J['LeftHandPinky1'],J['LeftHandIndex1']; hn=nz(np.cross(hd,IN-PK)); hn*=np.sign(hn[0]); an=nn*np.c_[lf,np.ones((len(p),2))]; do=an@hn; palm=(.45*ss(.15,-.35,do)*onh)[:,None]; C=C*(1-palm)+palm*(tone*.55+.45*np.array([.86,.62,.52])); kn=np.zeros(len(a))
for f_ in ('Index','Middle','Ring','Pinky'):
    for i,r_ in ((1,.0095),(2,.0075),(3,.006)): c=J['LeftHand%s%d'%(f_,i)]; kn=np.maximum(kn,np.exp(-((a-c-hn*.007)**2).sum(1)/(2*r_**2))*ss(0,.5,do))
C*=1-kn[:,None]*np.array([.03,.12,.13]); el=np.exp(-((a-EL-[0,0,-.03])**2).sum(1)/(2*.02**2))+.8*np.exp(-((a-KN-[0,.012,.05])**2).sum(1)/(2*.026**2)); C*=1-el[:,None]*np.array([.03,.07,.08]); sole=(ss(-.3,-.7,nn[:,1])*ss(.05,.03,a[:,1])*.4)[:,None]; C=C*(1-sole)+sole*np.array([.86,.62,.52])
nb=ss(.35,.7,nail)[:,None]*det[:,None]; C=C*(1-nb)+nb*np.array([.70,.06,.10])*(1+.04*np.clip(fine,-20,20)/20)[:,None]     # painted nails, red
im=np.zeros((S,S,3),np.float32); im[mk]=np.clip(C,0,1)*255; Image.fromarray(grow(im,mk,24).clip(0,255).round().astype(np.uint8)).save('w/body_base.png')
h=np.zeros((S,S),np.float32); h[mk]=np.clip(fine,-60,60)*.030*soft+(vn(p,.0011,41)*.5+vn(p,.0024,42)*.5)*.30+nb[:,0]*1.2; h=nd.gaussian_filter(grow(h[...,None],mk,8)[...,0],.7); nt=nz(np.stack([-nd.sobel(h,1)/8,nd.sobel(h,0)/8,np.ones_like(h)],-1)); Image.fromarray(((nt*.5+.5)*255).round().astype(np.uint8)).save('w/body_nrm.png'); np.savez('w/bodyskin.npz',F=T,UV=TU/S); print('bare triangles',len(T))
Image.open('w/body_base.png').resize((1000,1000)).save('shots/bodyskin.jpg',quality=85)
