# Folds round the nostrils and lumps by the lips: there the head keeps the library's own clean surface and only its broad shape changes. python unfold.py <in> <out>
import sys; sys.path.insert(0,'lib'); from headlib import *; import scipy.sparse as sp
q=dict(np.load(sys.argv[1])); V=q['V']; V0=np.load('../hero2/w/ict.npz')['V']; n=len(V); sk=T; e=np.r_[sk[:,[0,1]],sk[:,[1,2]],sk[:,[2,0]]]; M=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); M.data[:]=1; M=sp.diags(1/np.maximum(np.asarray(M.sum(1)).ravel(),1))@M
from hairreg import ss
ax=np.abs(V0[:,0]); d=V-V0; r=lambda cx,cy,rx,ry:np.hypot((ax-cx)/rx,(V0[:,1]-cy)/ry)
wing=(1-ss(.55,1.0,r(1.55,-.35,1.35,1.45)))*(V0[:,2]>8.0); lip=(1-ss(.6,1.,r(0,-4.9,2.6,1.15)))*(V0[:,2]>8.0); 
for k,it in ((wing,160),(lip*.8,40)):
    k=np.clip(k,0,1)[:,None]
    for _ in range(it): d=d*(1-k)+(M@d)*k
V1=V0+d; N0=np.nan_to_num(normals(V0,T)); N1=np.nan_to_num(normals(V1,T)); fn=lambda V:np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); a,b=fn(V0),fn(V1); c=(a*b).sum(1)/np.maximum(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1),1e-12); print('faces turned over',int((c<0).sum()),'moved mm most',(np.linalg.norm(V1-V,axis=1)[:11248].max()*10).round(1)); q['V']=V1; np.savez(sys.argv[2],**q)
# the inside of the nostrils must stay inside: find what the plain head hides there and draw it towards the middle of the nose
C0=np.load('../hero2/hero') if 0 else None; seen=np.zeros(len(T),bool); VG=np.load('../hero2/w/head-b2e.npz')['V'] if 0 else V0
near=(np.abs(VG[T].mean(1)[:,0])<3)&(np.abs(VG[T].mean(1)[:,1]+.4)<2.6)&(VG[T].mean(1)[:,2]>6)
for yaw,pit in ((0,0),(35,0),(-35,0),(70,0),(-70,0),(0,20),(45,20),(-45,20),(80,15),(-80,15),(20,-15),(-20,-15),(60,-10),(-60,-10)):
    P=cam(VG,1000,1000,9000,60,yaw,pit,(0,-.4,9)); i,_,_=raster(P,T,1000,1000); u,c_=np.unique(i[i>=0],return_counts=True); seen[u[c_>3]]=1
hid=near&~seen; hv=np.zeros(n,bool); hv[np.unique(T[hid])]=1; hv[np.unique(T[near&seen])]=0; print('inner nostril points',hv.sum()); V2=q['V'].copy()
for s in (-1,1):
    k=hv&(np.sign(VG[:,0])==s)&(np.abs(VG[:,0])>.15); 
    if not k.any(): continue
    c=V2[k].mean(0); tgt=np.array([s*.72,c[1],c[2]]); w=.62; V2[k]=tgt+(V2[k]-c)*(1-w)+0; print(s,'inner middle',c.round(2),'to',tgt.round(2))
q['V']=V2; np.savez(sys.argv[2],**q); np.save('w/inner.npy',hv)
