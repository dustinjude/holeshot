# Her clothes for the game: halter top, shorts, flat sandals, necklace, earrings, all on one sheet. python kitv.py <man.npz> <head.npz level> -> w/kit.npz
import sys; sys.path.insert(0,'lib'); import numpy as np; from ras import *; import scipy.sparse as sp; from scipy.spatial import cKDTree
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
m=np.load(sys.argv[1]); nm=[str(x) for x in m['names']]; J={k[2:]:m[k] for k in m.files if k.startswith('J_')}; ix=lambda *k:[i for i,q in enumerate(nm) if any(z in q for z in k)]
B=m['body'].astype(float); Q=m['Q1']; W=m['W'].astype(float)
# her chest carries the bust of the head model higher up: the cloth has to clear both
H=m['head'][:11248]; from headlib import T as TH; NH=np.nan_to_num(normals(H,TH)); tH=cKDTree(H)
parts=[]   # name, V, W, F, corner uv in metres on the chart
def adj(Q,n): e=np.r_[Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]; M=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); M.data[:]=1; return sp.diags(1/np.maximum(np.asarray(M.sum(1)).ravel(),1))@M
def layer(B,N,M,gap,flare,rounds,bust=False):
    P=B+N*gap
    def clear(P,g):
        d=((P-B)*N).sum(1); P=P+N*np.maximum(g-d,0)[:,None]
        if bust: d,i=tH.query(P); s=((P-H[i])*NH[i]).sum(1); k=(d<.03)&(s<g); P=P+NH[i]*np.where(k,g-s,0)[:,None]
        return P
    for _ in range(rounds): P=clear(.5*P+.5*(M@P),gap)
    P=P+N*flare[:,None]
    for _ in range(3): P=clear(.5*P+.5*(M@P),gap*.9)
    return P
def clip(P,B,W,T,f,keep):
    k=f>0; t=T[keep]; s=k[t].sum(1); ed={}; V=[P];BB=[B];WW=[W]; new=[]; cnt=len(P)
    def cut(a,b):
        nonlocal cnt; q=(min(a,b),max(a,b))
        if q not in ed: u=f[a]/(f[a]-f[b]); ed[q]=cnt; cnt+=1; [L.append((X[a]+(X[b]-X[a])*u)[None]) for L,X in ((V,P),(BB,B),(WW,W))]
        return ed[q]
    for tr in t[(s==1)|(s==2)]:
        two=k[tr].sum()==2; i=[q for q in range(3) if k[tr[q]]!=two][0]; a,b,c=tr[i],tr[(i+1)%3],tr[(i+2)%3]; p,q=cut(a,b),cut(a,c); new+=[[a,p,q]] if not two else [[p,b,c],[p,c,q]]
    V,BB,WW=map(np.concatenate,(V,BB,WW)); F=np.r_[t[s==3],np.array(new,int).reshape(-1,3)]; ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1); F=F[ar>1e-10]; u=np.unique(F); re=-np.ones(len(V),int); re[u]=np.arange(len(u)); return V[u],BB[u],WW[u],re[F]
def hem(V,BB,WW,F,deep=.9):
    "close the edge down to the skin so the cloth has thickness"
    e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; key=np.sort(e,1); _,i,c=np.unique(key,axis=0,return_index=True,return_counts=True); E=e[i[c==1]]; u=np.unique(E); re=-np.ones(len(V),int); re[u]=len(V)+np.arange(len(u)); Vi=V[u]+(BB[u]-V[u])*deep; return np.r_[V,Vi],np.r_[WW,WW[u]],np.r_[F,np.c_[E[:,1],E[:,0],re[E[:,0]]],np.c_[E[:,1],re[E[:,0]],re[E[:,1]]]],len(V),u
T,_=tris(Q); N=normals(B,T); n=len(B); M=adj(Q,n); arm=W[:,ix('Arm','Hand')].sum(1); x,y,z=B.T; ax=np.abs(x); mid=np.interp(y,[.75,.95,1.1,1.25,1.4,1.5],[-.03,-.035,-.02,-.03,-.045,-.04]); front=ss(-.01,.02,z-mid); az=np.arctan2(ax,z-mid)
# ---- the top
hemy=1.108; halt=np.interp(y,[1.20,1.27,1.31,1.36,1.42,1.47],[.30,.170,.138,.108,.086,.078])-ax; neck=1.418+.055*np.clip(ax/.07,0,1.4)**2+.22*np.clip(mid-z+.02,0,.2); band=np.minimum(neck-y,y-(neck-.030)); fF=np.where(ax<.10,np.maximum(np.minimum(halt,neck-y),band),np.minimum(halt,neck-y)); fB=1.245+.02*ss(.05,.12,ax)-y; f=np.where(front>.5,fF,fB); f=np.where((ax<.10)&(y>1.40),np.maximum(f,band),f); f=np.minimum(f,y-hemy); 
for _ in range(3): f=.6*f+.4*(M@f)
f=np.where(y>1.2,np.minimum(f,(.50-arm)*.12),f)
P=layer(B,N,M,.0060,.010*ss(1.19,1.11,y),16,True); kt=(arm[T]<.95).all(1)&(y[T]>1.05).all(1)&(y[T]<1.56).all(1); V,BB,WW,F=clip(P,B,W,T,f,kt)
def smoothw(V,W,F,r):
    e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr(); A.data[:]=1; A=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
    for _ in range(r): W=.5*W+.5*(A@W)
    return W
WW=smoothw(V,WW,F,3); V,WW,F,nb,_=hem(V,BB,WW,F); a_=np.arctan2(V[:,0],V[:,2]-np.interp(V[:,1],[.75,.95,1.1,1.25,1.4,1.5],[-.03,-.035,-.02,-.03,-.045,-.04])); U=a_[F].copy(); w_=np.ptp(U,axis=1)>np.pi; U[w_]=np.where(U[w_]<0,U[w_]+2*np.pi,U[w_]); uv=np.stack([U*.135,V[F][...,1]],-1); parts.append(('top',V,WW,F,uv)); print('top',len(F))
# ---- the shorts: loose, in one smooth fall over the front and the seat
f=np.minimum(1.074-y,y-.738); s=np.arctan2(z-mid,ax-.095); P=layer(B,N,M,.0050,.0075*ss(.90,.75,y)*(1+.30*np.sin(s*6+np.sign(x)*.4)),34)
c=(ax<.075)&(y>.80)&(y<.99); 
for _ in range(26): P2=.35*P+.65*(M@P); P=np.where(c[:,None],P2,P); d=((P-B)*N).sum(1); P=P+N*np.maximum(.005-d,0)[:,None]
kt=(arm[T]<.5).all(1)&(y[T]>.6).all(1)&(y[T]<1.2).all(1); V,BB,WW,F=clip(P,B,W,T,f,kt); WW=smoothw(V,WW,F,3); V,WW,F,nb,_=hem(V,BB,WW,F); sx=np.sign(V[F][...,0].mean(1)); cx=.092; X=V[F][...,0]*sx[:,None]; a_=np.arctan2(X-cx,V[F][...,2]-np.interp(V[F][...,1],[.75,.95,1.1],[-.012,-.03,-.02])); w_=np.ptp(a_,axis=1)>np.pi; a_[w_]=np.where(a_[w_]<0,a_[w_]+2*np.pi,a_[w_]); uv=np.stack([a_*.098,V[F][...,1]],-1); parts.append(('shorts',V,WW,F,uv)); print('shorts',len(F))
# ---- sandals: straps cut from the finer skin of the foot, a flat sole under it
B2=B; Q2=Q; W2=W; T2=T; N2=N; foot=B2[:,1]<.16
for sx,S in ((1,'Left'),(-1,'Right')):
    he,to,an=J[S+'Foot'],J[S+'ToeBase'],J[S+'Foot']; d=to-he; d[1]=0; d=nz(d); r=np.array([d[2],0,-d[0]]); q=B2-he; al=q@d; la=q@r; h=B2[:,1]; sel=foot&(np.sign(B2[:,0])==sx); L=al[sel].max(); c0=np.median(la[sel&(al>.06)&(h<.05)]) if (sel&(al>.06)&(h<.05)).any() else 0; tb=(to-he)@d
    toe=.011-np.abs(al-(tb+.004)+.25*(la-c0)*sx*0); tee=np.minimum(.0055-np.abs(la-c0*np.clip(al/.12,0,1)),np.minimum(np.minimum(al-.028,tb+.004-al),an[1]+.016-h)); ank=.0085-np.abs(h-(an[1]+.018+.12*(al)*-1*0)); top=(N2[:,1]>-.45)|(h>.03); f=np.maximum(np.maximum(toe,np.where(N2[:,1]>.05,tee,-1)),ank); f=np.where(top,f,-1); P=B2+N2*.0022; kt=sel[T2].all(1); V,BB,WW,F=clip(P,B2,W2,T2,f,kt); V,WW,F,nb,_=hem(V,BB,WW,F,1.); parts.append(('strap'+S,V,WW,F,None))
    lowm=sel&(h<.030); A=np.c_[al[lowm],la[lowm]]; g=np.linspace(A[:,0].min(),A[:,0].max(),22); lo=[];hi=[]
    for a in g: k=np.abs(A[:,0]-a)<.008; lo.append(A[k,1].min()); hi.append(A[k,1].max())
    lo,hi=np.array(lo),np.array(hi)
    for _ in range(3): lo[1:-1]=.5*lo[1:-1]+.25*(lo[:-2]+lo[2:]); hi[1:-1]=.5*hi[1:-1]+.25*(hi[:-2]+hi[2:])
    ring=np.r_[np.c_[g,hi+.003],[[g[-1]+.006,(hi[-1]*.65+lo[-1]*.35)],[g[-1]+.006,(hi[-1]*.35+lo[-1]*.65)]],np.c_[g,lo-.003][::-1],[[g[0]-.006,(lo[0]+hi[0])/2]]]; k=len(ring); pt=lambda y0,s_:np.c_[he[None,[0]]+(ring[:,[0]]*d[0]+ring[:,[1]]*r[0]),np.full(k,y0),he[None,[2]]+(ring[:,[0]]*d[2]+ring[:,[1]]*r[2])]; ce=np.array([ring.mean(0)]); cen=lambda y0:np.array([[he[0]+ce[0,0]*d[0]+ce[0,1]*r[0],y0,he[2]+ce[0,0]*d[2]+ce[0,1]*r[2]]]); y1=.0030; y0=-.0085
    V=np.r_[pt(y1,0),pt(y1,0),pt(y0,0),pt(y0,0),cen(y1),cen(y0)]; i=np.arange(k); j=(i+1)%k; F=np.r_[np.c_[i,j,np.full(k,4*k)],np.c_[k+i,2*k+i,2*k+j],np.c_[k+i,2*k+j,k+j],np.c_[3*k+j,3*k+i,np.full(k,4*k+1)]]
    if (np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]]))[1]<0: F=F[:,[0,2,1]]
    a=(V-he)@d; t_=ss(tb-.012,tb+.012,a); WW=np.zeros((len(V),W.shape[1])); WW[:,nm.index(S+'Foot')]=1-t_; WW[:,nm.index(S+'ToeBase')]=t_; parts.append(('sole'+S,V,WW,F,None)); print(S,'strap',len(parts[-2][3]),'sole',len(F),'lowest skin',B2[sel,1].min().round(4))
# ---- necklace: a thin chain lying on her collarbones, with the head's skin as its bed
hw=lambda P:(lambda w:w)(W[cKDTree(B2).query(P)[1]].astype(float)); K=64; th=np.linspace(-np.pi,np.pi,K,endpoint=False); c0=np.array([0,0,-.035]); pts=[]
for a in th:
    fr=(1+np.cos(a))/2; hgt=1.462-.052*fr**1.5; d=np.array([np.sin(a),0,np.cos(a)]); k=np.abs(H[:,1]-hgt)<.006; q=H[k]-[0,hgt,0]-c0; ang=(nz(q*[1,0,1])@d); b=np.argsort(-ang)[:8]; b=b[ang[b]>.97] if (ang[b]>.97).any() else b[:3]; pts.append(c0+[0,hgt,0]+d*(np.linalg.norm(q[b]*[1,0,1],axis=1).mean()+.0016))
X=np.array(pts); 
for _ in range(3): X=.5*X+.25*(np.roll(X,1,0)+np.roll(X,-1,0))
d,i=tH.query(X); s=((X-H[i])*NH[i]).sum(1); X=X+NH[i]*np.maximum(.0014-s,0)[:,None]
def tube(X,rad,sides,closed=True):
    t=nz(np.roll(X,-1,0)-np.roll(X,1,0)); u=nz(np.cross(t,[0,1,0])); v=np.cross(t,u); a=np.arange(sides)/sides*2*np.pi; V=(X[:,None]+rad*(np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*v[:,None])).reshape(-1,3); k=len(X); i=np.arange(k*sides).reshape(k,sides); j=np.roll(i,-1,0); i2,j2=np.roll(i,-1,1),np.roll(j,-1,1); return V,np.r_[np.stack([i,j,j2],-1).reshape(-1,3),np.stack([i,j2,i2],-1).reshape(-1,3)]
V,F=tube(X,.0010,4); parts.append(('gold',V,hw(V),F,None))
# ---- earrings: a small ring and a green drop from each lobe
hd=np.zeros(W.shape[1]); hd[nm.index('Head')]=1; from tilt import tilt; hv=tilt(np.load(sys.argv[2])['V'])
for sx in (-1,1):
    q=H[:9409]; V_=hv[:9409]; ear=(np.sign(V_[:,0])==sx)&(np.abs(V_[:,0])>6.55)&(V_[:,1]<1.2)&(V_[:,1]>-3)&(V_[:,2]<3); e=q[ear]; lob=e[np.argsort(e[:,1])[:10]].mean(0)+[sx*.001,.002,0]; a=np.linspace(0,2*np.pi,18,endpoint=False); ring=lob+np.c_[0*a,-.0055+.0062*np.cos(a),.0062*np.sin(a)]; V,F=tube(ring,.0008,4); parts.append(('gold',V,np.tile(hd,(len(V),1)),F,None))
    t=np.linspace(0,1,11); rad=.0078*np.sin(np.pi*t**1.55)**.85+.0002; yy=lob[1]-.0125-.030*t; k=12; b=np.arange(k)/k*2*np.pi; V=np.stack([lob[0]+rad[:,None]*np.cos(b)*.62,np.repeat(yy[:,None],k,1),lob[2]+rad[:,None]*np.sin(b)],-1).reshape(-1,3); i=np.arange(len(t)*k).reshape(-1,k); i0,i1=i[:-1],i[1:]; F=np.r_[np.stack([i0,np.roll(i0,-1,1),np.roll(i1,-1,1)],-1).reshape(-1,3),np.stack([i0,np.roll(i1,-1,1),i1],-1).reshape(-1,3)]; c=V.mean(0); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); 
    if ((V[F].mean(1)-c)*fn).sum()<0: F=F[:,[0,2,1]]
    parts.append(('green',V,np.tile(hd,(len(V),1)),F,None)); print('lobe',lob.round(3))
# ---- one sheet, 2048: top and shorts at true size, small flat patches for the rest
S=2048; ppm=S/(2*np.pi*.135+.06); out=dict(V=[],W=[],F=[],UV=[],part=[],vpart=[]); names=[]; b=0; place={'top':(0.0,0,1.095),'shorts':(0.0,None,.725)}; ytop=0
t_=parts[0]; s_=parts[1]; ht=(t_[4][...,1].max()-t_[4][...,1].min())*ppm; hs=(s_[4][...,1].max()-s_[4][...,1].min())*ppm; print('sheet: pixels a metre',round(ppm),'top',round(ht),'shorts',round(hs)); patch={'strap':(1500,8+ht+60),'sole':(1500,8+ht+220),'gold':(1500,8+ht+380),'green':(1500,8+ht+540)}
for nm_,V,WW,F,uv in parts:
    if uv is not None:
        u=uv.copy(); u[...,0]=(u[...,0]-u[...,0].min())*ppm+8; top_=8 if nm_=='top' else 8+ht+30; u[...,1]=top_+(uv[...,1].max()-u[...,1])*ppm
    else:
        k=[q for q in patch if nm_.startswith(q)][0]; c=V-V.mean(0); g=100/np.ptp(c,axis=0).max(); u=np.stack([c[F][...,0]*g+patch[k][0]+60,c[F][...,2 if k!='green' else 1]*g+patch[k][1]+60],-1)
    if nm_ not in names: names.append(nm_)
    out['V'].append(V);out['W'].append(WW);out['F'].append(F+b);out['UV'].append(u/S);out['part'].append(np.full(len(F),names.index(nm_)));b+=len(V)
np.savez('w/kit.npz',names=np.array(names),ppm=ppm,patch=np.array([patch[k] for k in ('strap','sole','gold','green')]),**{k:np.concatenate(v) for k,v in out.items() if v}); print('kit triangles',sum(len(f) for f in out['F']))
