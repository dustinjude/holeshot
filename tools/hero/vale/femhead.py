# The library's plain head reshaped onto the female sculpt, point for point
import sys; sys.path.insert(0,'lib'); from ras import *; from lmk import lmk; from PIL import Image,ImageDraw; from scipy.interpolate import RBFInterpolator; from scipy.spatial import cKDTree
b=np.load('hbm/bs.npz'); a=np.load('../hero/w/bs.npz'); mb=np.load('../hero/w/body.npz')
print('same faces as the male',(b['pv']==a['pv']).all(),'same skin layout',np.abs(b['uv']-a['uv']).max(),'level1 order',(b['q1']==mb['q1']).all())
Y=lambda p:np.c_[p[:,0],p[:,2],-p[:,1]]; F=Y(b['m2'])*100; Q=b['q2']; eL,eR=Y(b['eyeL'])*100,Y(b['eyeR'])*100; T,_=tris(Q); ec=eL.mean(0)*[0,1,1]
z=np.load('w/ict.npz'); V=z['V'].copy(); c=np.load('w/corr.npz'); idx=c['idx']; eI=V[21451:22221].mean(0); s=eI[0]/eL.mean(0)[0]; off=eI*[0,1,1]-ec*s; print('scale to library',round(s,3)); F=F*s+off; k=F[:,1]>-22; keep=k[T].all(1); T=T[keep]
eyes=[(Y(b['eye'+q])*100*s+off) for q in 'LR']
W=H=900; acc=np.zeros((478,3)); wt=np.zeros(478); vis=[]
from scipy.spatial import ConvexHull
ET=[]; base=len(F); P_=[F]
for e in eyes: h=ConvexHull(e); t=h.simplices.copy(); n=np.cross(e[t[:,1]]-e[t[:,0]],e[t[:,2]]-e[t[:,0]]); fl=(n*(e[t[:,0]]-e.mean(0))).sum(1)<0; t[fl]=t[fl][:,::-1]; ET.append(t+base); base+=len(e); P_.append(e)
A=np.concatenate(P_); TA=np.concatenate([T]+ET); N=normals(A,TA); cols=np.where(np.arange(len(TA))[:,None]<len(T),[205,160,135],[235,232,228]).astype(float); EC=[e.mean(0) for e in eyes]
for yaw,pit in ((0,0),(0,8),(0,-8),(22,0),(-22,0),(42,0),(-42,0)):
    P=cam(A,W,H,3000,90,yaw,pit,(0,0,4)); i,bc,zb=raster(P,TA,W,H); n,m=pick(N,TA,i,bc); x,_=pick(A,TA,i,bc); r=np.radians(-yaw); l=np.array([-.25,.4,.88]); l/=np.linalg.norm(l); L_=np.array([l[0]*np.cos(r)+l[2]*np.sin(r),l[1],-l[0]*np.sin(r)+l[2]*np.cos(r)]); sh=np.clip(n@L_,0,1)**.8*.75+.25; o=np.where(m[...,None],cols[np.maximum(i,0)],95.); isE=m&(i>=len(T))
    for e in EC: d=np.hypot(x[...,0]-e[0],x[...,1]-e[1]); o[isE&(d<.6)]=(80,55,35); o[isE&(d<.24)]=(10,10,10)
    br=m&~isE&(np.abs(np.abs(x[...,0])-3.3)<2.0)&(np.abs(x[...,1]-(EC[0][1]+1.75-.12*(np.abs(x[...,0])-2.7)**2))<.25)&(x[...,2]>5); o[br]=(70,48,38); o=np.clip(o*np.where(m,sh,1)[...,None],0,255).astype(np.uint8); L=lmk(o,'dl/mp/face_landmarker.task')
    if yaw in(0,42) and pit==0: im=Image.fromarray(o); vis.append(np.asarray(im)[60:860,100:800])
    if L is None: print('no face',yaw); continue
    a_=np.radians(yaw)
    for q,(u,v,_) in enumerate(L):
        cc,rr=int(u),int(v)
        if 0<=cc<W and 0<=rr<H and i[rr,cc]>=0: g=max(n[rr,cc]@np.array([np.sin(-a_),0,np.cos(a_)]),0)**3+1e-4; acc[q]+=g*x[rr,cc]; wt[q]+=g
Xf=acc/np.maximum(wt,1e-9)[:,None]; ok=np.arange(478)<468; ok&=(wt>.05)&(c['wt']>.05)&(c['d']<.35)&(np.linalg.norm(Xf-V[idx],axis=1)<4); mir=Xf.copy()
u=np.where(ok)[0]; _,first=np.unique(idx[u],return_index=True); u=u[first]; skin=np.arange(11248)
# neck, crown and sides are led there by nearest points, softly, a few times
rough=RBFInterpolator(V[idx[u]],Xf[u]-V[idx[u]],kernel='linear',smoothing=.05,neighbors=60)(V); fall=1.; V1=V+rough
Nf=normals(F,T); fv=np.unique(T); tr=cKDTree(F[fv]); Ti,ki=tris(z['F']); mats=list(z['mats']); Ts=Ti[np.isin(z['M'][ki],[mats.index('M_Face'),mats.index('M_BackHead')])]
hard=np.zeros(len(V),bool); earI=(np.abs(V[:,0])>6.9)&(V[:,1]>-2.6)&(V[:,1]<5.2)&(V[:,2]<3.6); inner=(np.abs(V[:,0])<3.2)&(V[:,1]<-1.9)&(V[:,1]>-5)&(V[:,2]<9.5)
from numpy.random import default_rng
for it in range(5):
    Nv=normals(V1,Ts); d,j=tr.query(V1[skin],k=8); J=fv[j]; comp=(Nf[J]*Nv[skin][:,None]).sum(-1); d=np.where(comp>.55,d,9e9); q=J[np.arange(len(skin)),d.argmin(1)]; good=(d.min(1)<3)&~earI[skin]&~inner[skin]; tgt=((F[q]-V1[skin])*Nf[q]).sum(1)[:,None]*Nf[q]; g=np.where(good)[0]; g=default_rng(it).choice(g,1800,replace=False); lm=np.where(good)[0]; dv=RBFInterpolator(V1[skin][g],tgt[g],kernel='thin_plate_spline',smoothing=[8,4,2,1,.5][it],neighbors=80)(V1); V1=V1+dv; print(it,'left to the sculpt mm',np.round(np.percentile(np.linalg.norm(tgt[lm],axis=1)*10,[50,95]),2))
V1=.5*(V1+0); np.savez('w/fem.npz',V=V1*2,F=F,T=T); V1=V1*2
out=vis
for yaw in (0,-40,-88):
    N1=normals(V1,Ts); P=cam(V1,W,H,3000,90,yaw,0,(0,0,2)); i,bc,_=raster(P,Ts,W,H); n,m=pick(N1,Ts,i,bc); r=np.radians(-yaw); l=np.array([.35,.45,.82]); l/=np.linalg.norm(l); L_=np.array([l[0]*np.cos(r)+l[2]*np.sin(r),l[1],-l[0]*np.sin(r)+l[2]*np.cos(r)]); sh=np.clip(n@L_,0,1)*.8+.2; out.append(np.where(m[...,None],sh[...,None]*np.array([222,190,170]),90).astype(np.uint8)[60:860,100:800])
im=Image.fromarray(np.concatenate(out,1)); im.resize((im.width//2,im.height//2),Image.LANCZOS).save('shots/fem.jpg',quality=88)
