# Her clothes for the game: a red summer dress with a tied waist, flat sandals, necklace with a drop, hoops, bangles, all on one sheet. python kitr.py <man.npz> <head.npz level> -> w/kit.npz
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
# ---- the bodice: round neck, wide straps, open to the middle of the shoulder blades
hemy=1.085; halt=np.interp(y,[1.20,1.27,1.31,1.36,1.42,1.48],[.30,.166,.143,.128,.118,.112])-ax; scoop=lambda y0,k:y0+k*(ax/.074)**2.6-y; fF=np.minimum(halt,np.where(ax<.125,scoop(1.394,.062),1)); fB=np.minimum(halt,np.where(ax<.125,scoop(1.322,.12),1)); f=np.where(front>.5,fF,fB); f=np.minimum(f,y-hemy)
for _ in range(3): f=.6*f+.4*(M@f)
f=np.where((y>1.2)&(y<1.36),np.minimum(f,(.50-arm)*.12),f)
P=layer(B,N,M,.0055,.0*y,20,True); kt=(arm[T]<.95).all(1)&(y[T]>.99).all(1)&(y[T]<1.56).all(1); V,BB,WW,F=clip(P,B,W,T,f,kt)
def smoothw(V,W,F,r):
    e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr(); A.data[:]=1; A=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
    for _ in range(r): W=.5*W+.5*(A@W)
    return W
WW=smoothw(V,WW,F,3); V,WW,F,nb,_=hem(V,BB,WW,F); a_=np.arctan2(V[:,0],V[:,2]-np.interp(V[:,1],[.75,.95,1.1,1.25,1.4,1.5],[-.03,-.035,-.02,-.03,-.045,-.04])); U=a_[F].copy(); w_=np.ptp(U,axis=1)>np.pi; U[w_]=np.where(U[w_]<0,U[w_]+2*np.pi,U[w_]); uv=np.stack([U*.135,V[F][...,1]],-1); parts.append(('top',V,WW,F,uv)); print('top',len(F))
# ---- the skirt: hangs from the widest point above it, with soft folds that open toward the hem
from scipy.spatial import ConvexHull
trunk=arm<.3; KA=96; th=np.arange(KA)/KA*2*np.pi; D2=np.c_[np.sin(th),np.cos(th)]; CZ=.03
def hull(y0,h=.014):
    q=B[trunk&(np.abs(y-y0)<h)][:,[0,2]]-[0,CZ]; e=ConvexHull(q).equations; d=D2@e[:,:2].T; r=np.where(d>1e-6,-e[:,2]/np.maximum(d,1e-6),9).min(1); return r
WY,HY=1.112,.635; ys=np.r_[np.linspace(WY,.95,9),np.linspace(.92,HY,15)]; R=np.array([hull(q) for q in ys]); 
for i in range(1,len(R)): R[i]=np.maximum(R[i],R[i-1]*(1 if ys[i]<.93 else 0))
from scipy.ndimage import gaussian_filter as gf
R=gf(R,(1.2,2.2),mode=('nearest','wrap')); dn=np.clip((WY-ys)/(WY-HY),0,1)[:,None]; fold=np.sin(9*th+1.1*np.sin(2*th+.7))*.62+np.sin(5*th+2.1)*.38; R=R+np.interp(ys,[1.06,1.09],[.0055,.0015])[:,None]+.0125*dn**1.6+(.0004+.0105*dn**1.4)*(fold[None]+.35); SK=np.stack([R*np.sin(th),np.repeat(ys[:,None],KA,1)+.006*dn*np.sin(4*th+1),R*np.cos(th)+CZ],-1)
def legw(P):
    t=.90*ss(1.0,.80,P[:,1]); sd=ss(-.115,.115,P[:,0]); w=np.zeros((len(P),W.shape[1])); w[:,nm.index('Hips')]=1-t; w[:,nm.index('LeftUpLeg')]=t*sd; w[:,nm.index('RightUpLeg')]=t*(1-sd); up=ss(1.0,1.11,P[:,1])[:,None]; w=w*(1-up); w[:,nm.index('Spine')]+=up[:,0]; return w
def shell(G,wrap=True):
    n_,k_=G.shape[:2]; i=np.arange(n_*k_).reshape(n_,k_); j=np.roll(i,-1,1) if wrap else i[:,1:]; i0=i if wrap else i[:,:-1]; return np.r_[np.stack([i0[:-1],i0[1:],j[1:]],-1).reshape(-1,3),np.stack([i0[:-1],j[1:],j[:-1]],-1).reshape(-1,3)]
hm=SK[-1:].copy(); hm[...,0]*=.965; hm[...,2]=(hm[...,2]-CZ)*.965+CZ; hm[...,1]+=.012; G=np.concatenate([SK,hm]); V=G.reshape(-1,3); F=shell(G); a_=np.r_[np.tile(th,len(G))]; U=a_[F].copy(); w_=np.ptp(U,axis=1)>np.pi; U[w_]=np.where(U[w_]<np.pi,U[w_]+2*np.pi,U[w_]); vv_=np.r_[np.repeat(ys,KA),np.full(KA,ys[-1]-.012)]; uv=np.stack([U*.135,vv_[F]],-1); parts.append(('skirt',V,legw(V),F,uv)); print('skirt',len(F),'hem half width',np.abs(SK[-1][:,0]).max().round(3))
# ---- the sash and its knot
k9=7; q=np.linspace(-1,1,k9); wy=1.110; rw=np.stack([gf(np.maximum(hull(wy+.026*s_,.008),hull(wy+.026*s_-.014,.008)),1.5,mode='wrap')+.0135 for s_ in q[::-1]]); rs=rw[k9//2]; pr_=np.sqrt(np.clip(1-q**2*.92,0,1)); tilt_=.006*np.sin(th-.9); G=np.stack([np.stack([(r_-.004*(1-p_))*np.sin(th),wy+.024*s_*(1+.10*np.sin(3*th))+tilt_,(r_-.004*(1-p_))*np.cos(th)+CZ],-1) for s_,p_,r_ in zip(q[::-1],pr_,rw)]); V=G.reshape(-1,3); F=shell(G); a_=np.tile(th,k9); U=a_[F].copy(); w_=np.ptp(U,axis=1)>np.pi; U[w_]=np.where(U[w_]<np.pi,U[w_]+2*np.pi,U[w_]); vv_=np.repeat(q[::-1]*.030,KA); w=np.zeros((len(V),W.shape[1])); w[:,nm.index('Spine')]=1; parts.append(('sash',V,w,F,np.stack([U*.135,vv_[F]],-1)))
kt_=.62; ki=int(round(kt_/(2*np.pi)*KA)); c0=np.array([(rs[ki]+.008)*np.sin(kt_),wy+tilt_[ki],(rs[ki]+.008)*np.cos(kt_)+CZ]); nk=np.array([np.sin(kt_),0,np.cos(kt_)]); tk=np.array([np.cos(kt_),0,-np.sin(kt_)])
lat=np.linspace(0,np.pi,8); lon=np.arange(12)/12*2*np.pi; G=np.stack([c0+(.017*np.sin(a)*np.cos(lon))[:,None]*tk+(.020*np.cos(a)+.004*np.sin(a)*np.cos(lon))[:,None]*[0,1,0]+(.012*np.sin(a)*np.sin(lon))[:,None]*nk for a in lat]); V=G.reshape(-1,3); F=shell(G); w=np.zeros((len(V),W.shape[1])); w[:,nm.index('Spine')]=1; parts.append(('knot',V,w,F,None))
for sd_,ln,lean in ((-1,.20,-.10),(1,.165,.16)):
    t=np.linspace(0,1,12); yy=c0[1]-.008-ln*t; an_=kt_+sd_*.02+lean*t; rr=np.array([np.interp((an_[i]%(2*np.pi))*KA/(2*np.pi),np.arange(KA+1),np.r_[R[np.argmin(np.abs(ys-yy[i]))],R[np.argmin(np.abs(ys-yy[i]))][0]]) for i in range(12)]); rr=gf(np.maximum(rr+.0065+.003*(sd_>0),np.interp(t,[0,.15,.4],[rs[ki]+.012,rs[ki]+.012,0])),1.); mid_=np.stack([rr*np.sin(an_),yy,rr*np.cos(an_)+CZ],-1); hw_=np.interp(t,[0,.12,.5,1],[.007,.014,.019,.022]); tk_=np.stack([np.cos(an_),0*t,-np.sin(an_)],-1); nk_=np.stack([np.sin(an_),0*t,np.cos(an_)],-1); G=np.stack([mid_+tk_*(hw_*e)[:,None]+nk_*(.0035*np.cos(e*2.2+t*3)*np.minimum(1,t*4))[:,None]+np.array([0,1.,0])*(.012*e*t**6*sd_)[:,None] for e in (-1,-.5,0,.5,1)],1); V=G.reshape(-1,3); F=shell(G,False); parts.append(('tail',V,legw(V),F,None))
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
    fr=(1+np.cos(a))/2; hgt=1.497-.090*fr**1.9; d=np.array([np.sin(a),0,np.cos(a)]); k=np.abs(H[:,1]-hgt)<.006; q=H[k]-[0,hgt,0]-c0; ang=(nz(q*[1,0,1])@d); b=np.argsort(-ang)[:8]; b=b[ang[b]>.97] if (ang[b]>.97).any() else b[:3]; pts.append(c0+[0,hgt,0]+d*(np.linalg.norm(q[b]*[1,0,1],axis=1).mean()+.0016))
X=np.array(pts); 
for _ in range(3): X=.5*X+.25*(np.roll(X,1,0)+np.roll(X,-1,0))
d,i=tH.query(X); s=((X-H[i])*NH[i]).sum(1); X=X+NH[i]*np.maximum(.0014-s,0)[:,None]
def tube(X,rad,sides,ref=(0,1,0)):
    t=nz(np.roll(X,-1,0)-np.roll(X,1,0)); u=nz(np.cross(t,ref)); v=np.cross(t,u); a=np.arange(sides)/sides*2*np.pi; V=(X[:,None]+rad*(np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*v[:,None])).reshape(-1,3); k=len(X); i=np.arange(k*sides).reshape(k,sides); j=np.roll(i,-1,0); i2,j2=np.roll(i,-1,1),np.roll(j,-1,1); return V,np.r_[np.stack([i,j,j2],-1).reshape(-1,3),np.stack([i,j2,i2],-1).reshape(-1,3)]
V,F=tube(X,.0010,4); parts.append(('gold',V,hw(V),F,None))
fi=np.argmax(X[:,2]-10*np.abs(X[:,0])); pc=X[fi]; t=np.linspace(0,1,9); rad=.0048*np.sin(np.pi*t**1.5)**.9+.0002; yy=pc[1]-.001-.016*t; k=10; b_=np.arange(k)/k*2*np.pi; V=np.stack([pc[0]+rad[:,None]*np.cos(b_),np.repeat(yy[:,None],k,1),np.repeat((np.interp(yy,H[(np.abs(H[:,0])<.012)&(H[:,2]>0)][np.argsort(H[(np.abs(H[:,0])<.012)&(H[:,2]>0)][:,1])][:,1],H[(np.abs(H[:,0])<.012)&(H[:,2]>0)][np.argsort(H[(np.abs(H[:,0])<.012)&(H[:,2]>0)][:,1])][:,2])+.0030)[:,None],k,1)+rad[:,None]*np.sin(b_)*.5],-1).reshape(-1,3); F=shell(V.reshape(9,k,3))[:,[0,2,1]]; c=V.mean(0); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if ((V[F].mean(1)-c)*fn).sum()>0 else F[:,[0,2,1]]; parts.append(('gold',V,hw(V),F,None))
# ---- big thin hoops from each lobe, turned a little to the front
hd=np.zeros(W.shape[1]); hd[nm.index('Head')]=1; from tilt import tilt; hv=tilt(np.load(sys.argv[2])['V']); HR=.0245
for sx in (-1,1):
    q=H[:9409]; V_=hv[:9409]; ear=(np.sign(V_[:,0])==sx)&(np.abs(V_[:,0])>6.55)&(V_[:,1]<1.2)&(V_[:,1]>-3)&(V_[:,2]<3); e=q[ear]; lob=e[np.argsort(e[:,1])[:10]].mean(0)+[sx*.004,.002,.001]; a=np.linspace(0,2*np.pi,36,endpoint=False); pl=np.array([sx*np.sin(.75),0,np.cos(.75)]); ring=lob+np.array([0,-HR+.001,0])+HR*(np.cos(a)[:,None]*[0,1,0]+np.sin(a)[:,None]*pl); V,F=tube(ring,.00155,6,np.cross(pl,[0,1,0])); parts.append(('gold',V,np.tile(hd,(len(V),1)),F,None)); print('lobe',lob.round(3))
# ---- three bangles on the left wrist
wr,el=J['LeftHand'],J['LeftForeArm']; dr=nz(el-wr); u_=nz(np.cross(dr,[0,0,1.])); v_=np.cross(dr,u_); fa=W[:,ix('LeftForeArm','LeftHand')].sum(1)>.5
for i_,o_ in enumerate((.030,.040,.049)):
    c=wr+dr*o_; q=B[fa]-c; s_=np.abs(q@dr)<.012; q=q[s_]; c=c+u_*((q@u_).max()+(q@u_).min())/2+v_*((q@v_).max()+(q@v_).min())/2; q=B[fa][s_]-c; ru=np.abs(q@u_).max()+.0035; rv=np.abs(q@v_).max()+.0035; a=np.linspace(0,2*np.pi,28,endpoint=False); X_=c+np.cos(a)[:,None]*u_*ru+np.sin(a)[:,None]*v_*rv+dr*((.003*np.sin(a+i_*2))[:,None]); V,F=tube(X_,.0013+.0006*(i_==1),5,dr); w=np.tile(hw(c[None]+u_*ru),(len(V),1)); parts.append(('gold',V,w,F,None))
# ---- one sheet, 2048: top and shorts at true size, small flat patches for the rest
S=2048; ppm=1700.; out=dict(V=[],W=[],F=[],UV=[],part=[],vpart=[]); names=[]; b=0; place={'top':(0.0,0,1.095),'shorts':(0.0,None,.725)}; ytop=0
t_=parts[0]; s_=parts[1]; h3=.066*ppm; ht=(t_[4][...,1].max()-t_[4][...,1].min())*ppm; hs=(s_[4][...,1].max()-s_[4][...,1].min())*ppm; print('sheet end',round(8+ht+hs+52+h3)); patch={'strap':(1640,60),'sole':(1640,230),'gold':(1640,400),'green':(1640,570),'knot':(1640,740),'tail':(1640,910)}
for nm_,V,WW,F,uv in parts:
    if uv is not None:
        u=uv.copy(); u[...,0]=(u[...,0]-u[...,0].min())*ppm+8; top_={'top':8,'skirt':8+ht+26,'sash':8+ht+26+hs+26}[nm_]; u[...,1]=top_+(uv[...,1].max()-u[...,1])*ppm
    else:
        k=[q for q in patch if nm_.startswith(q)][0]; c=V-V.mean(0); g=100/np.ptp(c,axis=0).max(); u=np.stack([c[F][...,0]*g+patch[k][0]+60,c[F][...,2 if k not in('green','knot','tail') else 1]*g+patch[k][1]+60],-1)
    if nm_ not in names: names.append(nm_)
    out['V'].append(V);out['W'].append(WW);out['F'].append(F+b);out['UV'].append(u/S);out['part'].append(np.full(len(F),names.index(nm_)));b+=len(V)
np.savez('w/kit.npz',names=np.array(names),ppm=ppm,patch=np.array([patch[k] for k in ('strap','sole','gold','green','knot','tail')]),**{k:np.concatenate(v) for k,v in out.items() if v}); print('kit triangles',sum(len(f) for f in out['F']))
