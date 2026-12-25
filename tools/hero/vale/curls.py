# Her hair: long loose curls from a middle parting, bangs swept to both sides. Strips that grow from the scalp, fall, and rest on her shoulders. python curls.py <head.npz> <man.npz> -> w/hair.npz (metres), w/hairtex.png
import sys; sys.path.insert(0,'lib'); from headlib import *; from hairreg import *; from scipy.spatial import cKDTree
V=np.load(sys.argv[1])['V'][:11248]; m=np.load(sys.argv[2]); H=m['head'][:11248]; NH=np.nan_to_num(normals(H,T)); nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9); rng=np.random.default_rng(11)
B=m['m2']; Tb,_=tris(m['Q2']); NB=normals(B,Tb); hb=B[:,1]<H[:,1].max()-.30; arm=m['W2'][:,[i for i,k in enumerate(m['names']) if 'ForeArm' in str(k) or 'Hand' in str(k)]].sum(1)<.3; CP=np.r_[H,B[hb&arm]]; CN=np.r_[NH,NB[hb&arm]]; KQ=np.load('w/kit.npz'); KF=KQ['F'][KQ['part']==0]; ku=np.unique(KF); KN_=np.nan_to_num(normals(KQ['V'],KF))[ku]; kd,_=cKDTree(B).query(KQ['V'][ku]); kk=kd>.0035; CP=np.r_[CP,KQ['V'][ku][kk]]; CN=np.r_[CN,KN_[kk]]; ct=cKDTree(CP)
def push(p,gap):
    d,i=ct.query(p,k=4); w=1/(d+1e-3)**2; w/=w.sum(1,keepdims=True); q=(CP[i]*w[...,None]).sum(1); n=nz((CN[i]*w[...,None]).sum(1)); s=((p-q)*n).sum(1); k=(np.linalg.norm(p-q,axis=1)<.06)|(s<0); return p+n*np.where(k,np.maximum(gap-s,0),0)[:,None],n,s
hs=above(V)+.6; c=V[T].mean(1); ok=hs[T].min(1)>-.05; A=np.linalg.norm(np.cross(H[T[:,1]]-H[T[:,0]],H[T[:,2]]-H[T[:,0]]),axis=1)*ok
def roots(k,sel,rad):
    t=rng.choice(len(T),k*30,p=A/A.sum()); r=rng.random((len(t),2)); f=r.sum(1)>1; r[f]=1-r[f]; g=lambda X:X[T[t,0]]+(X[T[t,1]]-X[T[t,0]])*r[:,:1]+(X[T[t,2]]-X[T[t,0]])*r[:,1:]; P,U=g(H),g(V); s=sel(U); P,U=P[s],U[s]; keep=[]
    for i in range(len(P)):
        if len(keep)>=k: break
        if not keep or np.linalg.norm(P[keep]-P[i],axis=1).min()>rad: keep.append(i)
    return P[keep],U[keep]
Ez=H[:,1].max(); CH=np.array([0,Ez-.115,H[np.argmax(H[:,1]),2]])   # middle of the skull
out=[]
def grow_(P,U,ln,ride,wd,seg,curl,kinds,kind,ao):
    n=len(P); sx=np.where(np.abs(U[:,0])>.25,np.sign(U[:,0]),rng.choice([-1.,1],n)); L=ln*rng.uniform(.84,1.12,n); st=L/seg; p=P.copy(); _,nr,_=push(p,.0); pts=[p-nr*.003]; nor=[nr]; ride=ride*rng.uniform(.75,1.2,n); az=azim(U); vel=None
    for s in range(seg):
        t=(s+1)/seg; dn=np.clip((CH[1]+.03-p[:,1])/.10,0,1)[:,None]      # how far down past the widest part of the head
        if kind=='bang': a=np.stack([sx*(.75+.5*np.clip(t*2,0,1)),-.35-1.0*t+0*sx,(.55-1.5*t)+0*sx],1)
        else:
            back=np.clip(np.abs(az)/90,0,1); a=np.stack([sx*np.interp(back,[0,1,2],[1.0,.75,.12]),-.30+0*sx,-np.interp(back,[0,.5,1],[.55,.75,.5])],1)
        q,nn,_=push(p,0); a=a-nn*(a*nn).sum(1,keepdims=True)*(1-dn); fr=np.clip((95-np.abs(az))/30,0,1); wob=np.sin(az*.21+3)*.05; fall=np.stack([sx*(-.10*fr)+wob*(1-fr),-np.ones(n),.20*fr-.10*(1-fr)],1); d=nz(nz(a)*(1-dn)+fall*dn) if kind!='bang' else nz(a); vel=d if vel is None else nz(vel*.45+d*.55); p=p+vel*st[:,None]; gap=ride*np.interp(t,[0,.12,.35,.7,1],[.25,.75,1.,.9,.6]) if kind!='bang' else ride*np.interp(t,[0,.15,.5,1],[.3,1.,1.15,1.0]); gap=np.where(p[:,1]<Ez-.27,np.minimum(gap,.022)*rng.uniform(.6,1.2,n),gap); p,nn,_=push(p,gap); pts.append(p.copy()); nor.append(nn)
    X=np.stack(pts,1); Nn=np.stack(nor,1); 
    for _ in range(9): X[:,1:-1]=.5*X[:,1:-1]+.25*(X[:,:-2]+X[:,2:]); Nn[:,1:-1]=nz(.5*Nn[:,1:-1]+.25*(Nn[:,:-2]+Nn[:,2:]))
    tan=nz(np.gradient(X,axis=1)); out_=X-np.array([CH[0],0,CH[2]]); out_[...,1]*=0; w_=np.clip((CH[1]-X[...,1:2])/.12,0,1); face=nz(Nn*(1-w_)+nz(out_)*w_); sd=nz(np.cross(face,tan)); t=np.linspace(0,1,seg+1)[None]; ph=(np.round(az/24)*2.1+np.round(U[:,1]/3)*1.3+rng.normal(size=n)*.55)[:,None]; lam=rng.uniform(.135,.19,n)[:,None]; arc=t*L[:,None]; am=curl*np.interp(t,[0,.15,.45,1],[0,.25,.85,1.25])*rng.uniform(.7,1.3,n)[:,None]; X=X+sd*(am*np.sin(arc*6.28/lam+ph))[...,None]+face*(am*.75*(np.cos(arc*6.28/lam+ph)+.6))[...,None]; X[:,1:-1]=.5*X[:,1:-1]+.25*(X[:,:-2]+X[:,2:]); q_=X.shape; X=push(X.reshape(-1,3),np.tile(np.interp(np.linspace(0,1,seg+1),[0,.15,.3],[-1,0,.006]),n))[0].reshape(q_); tan=nz(np.gradient(X,axis=1)); sd=nz(np.cross(face,tan))
    for _ in range(5): sd[:,1:-1]=nz(.5*sd[:,1:-1]+.25*(sd[:,:-2]+sd[:,2:]))
    tw=(rng.normal(size=n)*.22)[:,None]+.32*np.interp(t,[0,.3,1],[0,.4,1])*np.sin(arc*6.28/lam+ph+1); sd=sd*np.cos(tw)[...,None]+face*np.sin(tw)[...,None]; w=wd*rng.uniform(.8,1.2,n)[:,None]*np.interp(t,[0,.12,.7,1],[.55,1,1.,.72]); a=X-sd*w[...,None]*.5; b=X+sd*w[...,None]*.5; ns=nz(face+.0*sd); k=rng.choice(kinds,n); u0=(k+.03)/8; u1=(k+.97)/8; uv=np.zeros((n,seg+1,2,2)); uv[:,:,0,0]=u0[:,None]; uv[:,:,1,0]=u1[:,None]; uv[...,1]=t[...,None]*np.minimum(1,1); shade=ao*rng.uniform(.80,1.15,n)[:,None,None]*np.interp(t,[0,.1,.4,1],[.60,.80,1.0,1.08])[...,None]*np.ones((1,1,2)); out.append((np.stack([a,b],2),np.stack([nz(ns-.35*sd),nz(ns+.35*sd)],2),uv,shade)); print(kind,n,'strips')
hsU=lambda U:above(U)+.6; aU=lambda U:np.abs(azim(U))
from tilt import tilt
A4,_,_,_=np.linalg.lstsq(np.c_[tilt(V[:9409]),np.ones(9409)],H[:9409],rcond=None); tf=lambda P:np.c_[tilt(P),np.ones(len(P))]@A4
grow_(*roots(64,lambda U:(hsU(U)>.5),.017),.46,.010,.062,14,.006,[0,1],'fall',.80)
grow_(*roots(112,lambda U:(hsU(U)>.6)&((U[:,1]>4.5)|(aU(U)<100)),.0125),.50,.019,.050,24,.011,[1,2,3],'fall',.92)
grow_(*roots(84,lambda U:(hsU(U)>1.2)&((U[:,1]>5)|((aU(U)>70)&(aU(U)<115))),.0145),.48,.029,.038,26,.013,[2,3,4],'fall',1.10)
grow_(*roots(20,lambda U:(hsU(U)>1.6)&(aU(U)>25),.02),.44,.036,.020,24,.015,[5,6],'fall',1.2)
# the parting: strips that start on the middle line, front to crown, and lie down to each side
def path(G,n,wd,kinds,ao,jit,gap,lay):
    "strips along guide points in the head library's own space; G: guides by control points"
    from scipy.interpolate import CubicSpline
    k=G.shape[1]; X=np.stack([CubicSpline(np.linspace(0,1,k),g)(np.linspace(0,1,n+1)) for g in G]); m_=len(G); X=tf(X.reshape(-1,3)); q,nn,s_=push(X,0); t=np.tile(np.linspace(0,1,n+1),m_); want=np.repeat(gap,n+1)*np.interp(t,[0,.12,.4,1],[.15,.7,1,1.15]); X,nn,_=push(X,want); X=X.reshape(m_,n+1,3); nn=nn.reshape(m_,n+1,3)
    for _ in range(2): X[:,1:-1]=.5*X[:,1:-1]+.25*(X[:,:-2]+X[:,2:])
    X,_,_=push(X.reshape(-1,3),want*.75); X=X.reshape(m_,n+1,3); rd=nz((X-np.array([CH[0],0,CH[2]]))*[1,0,1]); wd_=np.clip((CH[1]+.01-X[...,1:2])/.07,0,1); nn=nz(nn*(1-.85*wd_)+rd*.85*wd_); tan=nz(np.gradient(X,axis=1)); sd=nz(np.cross(nn,tan)); w=wd*rng.uniform(.8,1.2,m_)[:,None]*np.interp(np.linspace(0,1,n+1),[0,.15,.7,1],[.6,1,1,.75])[None]; tw=(rng.normal(size=m_)*.18)[:,None]; sd=sd*np.cos(tw)[...,None]+nn*np.sin(tw)[...,None]; k_=rng.choice(kinds,m_); u0=(k_+.03)/8; u1=(k_+.97)/8; uv=np.zeros((m_,n+1,2,2)); uv[:,:,0,0]=u0[:,None]; uv[:,:,1,0]=u1[:,None]; uv[...,1]=np.linspace(0,1,n+1)[None,:,None]; sh=ao*rng.uniform(.85,1.12,m_)[:,None,None]*np.interp(np.linspace(0,1,n+1),[0,.1,.5,1],[.72,.88,1,1.1] if lay!='parting' else [.72,.85,.62,.38])[None,:,None]*np.ones((1,1,2)); out.append((np.stack([X-sd*w[...,None]*.5,X+sd*w[...,None]*.5],2),np.stack([nn,nn],2),uv,sh)); print(lay,m_,'strips')
top=lambda z:np.interp(z,ZT,YT)   # height of the scalp along the middle line
ml=np.abs(V[:9409,0])<.5; zz=V[:9409][ml]; zz=zz[zz[:,1]>6.0]; o_=np.argsort(zz[:,2]); zb=np.linspace(zz[:,2].min(),zz[:,2].max(),24); ZT=zb; YT=np.array([zz[np.abs(zz[:,2]-q)<.9][:,1].max() if (np.abs(zz[:,2]-q)<.9).any() else 8. for q in zb])
G=[]
for sx in (-1,1):
    for z0 in np.linspace(5.6,-6.5,17):
        z0=z0+rng.normal()*.15; y0=top(z0); G.append([[sx*.05,y0+.05,z0],[sx*3.4,y0-.7,z0-.7],[sx*6.6,y0-3.6,z0-1.8],[sx*8.2,y0-7.6,z0-2.6],[sx*8.6,y0-11.5,z0-3.2]])
path(np.array(G),8,.030,[1,2],.95,0,np.full(len(G),.017),'parting')
G=[]
for x0 in np.r_[np.linspace(-4.2,4.2,13),np.linspace(-3.4,3.4,11)]:
    z0=-3.2-1.6*(len(G)>=13)+rng.normal()*.3; j=lambda s:rng.normal()*s; G.append([[x0*.35,top(z0)+.05,z0],[x0*.9,top(z0)-2.2,z0-3.6],[x0*1.25+j(.2),3.0,-10.2],[x0*1.5+j(.5),-4,-10.6],[x0*1.6+j(.8),-11,-9.6],[x0*1.75+j(1),-18,-10.5],[x0*1.7+j(1),-25-j(1.5),-11.5]])
path(np.array(G),16,.036,[2,3],1.0,0,np.full(len(G),.034),'crown')
G=[]
for sx in (-1,1):
    for q in range(17):   # full locks that come down in front of each shoulder
        u=q/16; z0=3.2-5.5*u; ph=u*7+rng.normal()*.4; w=lambda a,k:a*np.sin(ph+k*1.45); j=lambda s:rng.normal()*s; o_=(q%2)*.8
        G.append([[sx*.1,top(z0)+.05,z0],[sx*(5.6+o_*.3),8.6,z0*.7+.6],[sx*(8.5+o_*.6),3.2,1.6-2.2*u],[sx*(9.0+o_+w(.5,1)),-3.5,1.6-2.4*u+w(.4,1)],[sx*(8.4+o_+w(.9,2)+j(.3)),-10,2.0-2*u],[sx*(8.3+2.2*(u-.4)+w(1.1,3)+j(.4)),-16.5,3.5],[sx*(8.4+3.4*(u-.4)+w(1.2,4)+j(.5)),-23,5.5],[sx*(8.2+4.0*(u-.4)+w(1.2,5)+j(.6)),-29.5+j(1.5),7.0],[sx*(7.9+4.0*(u-.4)+w(.9,6)+j(.7)),-34.5+j(2.5),7.5]])
path(np.array(G),24,.030,[1,2,3],1.0,0,np.linspace(.008,.020,len(G)),'front locks')
# curtain bangs: from the front of the parting, down over the temple, past the cheekbone and away
def bangs(n,wd,kinds,ao,gap,drop,lay):
    G=[]
    for sx in (-1,1):
        for u in (np.arange(n)+rng.random(n)*.6)/n:   # 0: the lock nearest the middle of the forehead, 1: the one furthest back
            z0=7.6-3.6*u+rng.normal()*.15; j=lambda s:rng.normal()*s; y0=top(z0)
            G.append([[sx*(.08+.1*u),y0+.05,z0],[sx*(2.0+1.2*u+j(.15)),9.6-.2*u+j(.15),8.3-2.6*u],[sx*(4.2+1.3*u+j(.2)),6.8+.2*u+j(.2),7.4-2.6*u],[sx*(5.9+1.2*u+j(.25)),3.5-.2*u+j(.3),6.2-2.6*u],[sx*(7.0+1.0*u+j(.3)),.2-1.2*u+j(.5)-drop,5.0-2.4*u],[sx*(8.0+1.0*u+j(.4)),-3.6-1.6*u+j(.6)-drop,3.8-2.4*u],[sx*(8.0+1.2*u+j(.5)),-8.0-2.4*u+j(1.2)-drop*1.5,3.4-2.6*u],[sx*(8.8+1.2*u+j(.6)),-12.5-3*u+j(1.6)-drop*1.5,3.6-2.8*u]])
    path(np.array(G),16,wd,kinds,ao,0,np.full(len(G),gap)*rng.uniform(.8,1.3,len(G)),lay)
bangs(9,.021,[1,2],.92,.008,0,'bangs'); bangs(10,.017,[3,4],1.12,.014,.8,'bangs over'); bangs(4,.010,[5,6],1.2,.018,.3,'wisps')
P_,N_,U_,C_,I_=[],[],[],[],[]; b0=0
for X,Nn,uv,sh in out:
    n,s,_,_=X.shape; i=np.arange(n*s*2).reshape(n,s,2)+b0; q=np.stack([i[:,:-1,0],i[:,:-1,1],i[:,1:,1],i[:,1:,0]],-1).reshape(-1,4); P_.append(X.reshape(-1,3)); N_.append(Nn.reshape(-1,3)); U_.append(uv.reshape(-1,2)); C_.append(sh.reshape(-1)); I_.append(np.r_[q[:,[0,1,2]],q[:,[0,2,3]]]); b0+=n*s*2
P,N2,U,C,I=map(np.concatenate,(P_,N_,U_,C_,I_)); np.savez('w/hair.npz',P=P,N=N2,UV=U,AO=C,I=I); print('hair triangles',len(I),'lowest',P[:,1].min().round(2),'widest',np.ptp(P[:,0]).round(2))
# the locks themselves: eight columns, solid and dark to thin and wispy, brown warming to auburn at the ends
S=4; Wc,Hc=128,1024; tex=np.zeros((Hc,Wc*8,4),np.float32); y=np.arange(Hc); rg=np.random.default_rng(3)
for k in range(8):
    cnt=[210,190,120,95,74,46,24,150][k]; wide=[.98,.96,.92,.86,.80,.74,.66,.4][k]; a=np.zeros((Hc,Wc*S),np.float32); col=np.zeros((Hc,Wc*S,3),np.float32); xs=np.arange(Wc*S)+.5; order=np.sort(rg.random(cnt))
    for j,dep in enumerate(order):
        x0=rg.uniform(-1,1)*wide*.5; lk=np.round(x0*4)/4; ph=lk*9+rg.normal()*.35; am=(.03+.05*rg.random())*(.4+k*.12); t=y/Hc; ed=1-.55*np.clip((t-.55)/.45,0,1)**1.5*(rg.random()); xc=(.5+x0*ed*np.interp(t,[0,.08,1],[.86,1,1])+am*np.sin(t*2*np.pi*rg.uniform(2.6,3.4)+ph)*np.interp(t,[0,.3,1],[.1,.7,1]))*Wc*S; end=rg.uniform(.80,1.0)*Hc if k<7 else Hc; w=rg.uniform(1.3,3.0)*S*(1.35 if k<2 else 1.0)*np.clip((end-y)/(Hc*.16),0,1)**.7*np.interp(t,[0,.03],[.7,1]); br=(.62+.85*dep)*rg.uniform(.85,1.15); warm=np.clip(np.interp(t,[0,.3,.6,1],[.02,.10,.45,.95])+rg.normal()*.13,0,1)[:,None]; cc=(np.array([66,45,36.])*(1-warm)+np.array([156,98,66.])*warm)*br; lo=np.clip((xc-w).astype(int)-1,0,Wc*S-1); 
        d=np.abs(xs[None]-xc[:,None]); cov=np.clip(w[:,None]*.5+.5-d,0,1); sh=1-.45*np.clip(d/np.maximum(w[:,None]*.5,1),0,1); col=col*(1-cov[...,None])+cc[:,None]*sh[...,None]*cov[...,None]; a=np.maximum(a,cov)
    a_=a.reshape(Hc,Wc,S).mean(-1); c_=(col*a[...,None]).reshape(Hc,Wc,S,3).mean(2)/np.maximum(a_,1e-3)[...,None]; c_=np.where(a_[...,None]>.02,c_,np.array([80,54,42.])); tex[:,k*Wc:(k+1)*Wc,:3]=c_; tex[:,k*Wc:(k+1)*Wc,3]=a_*255
lash=np.asarray(Image.open('w/strands2.png')).astype(np.float32); tex[:,896:]=lash[:,896:]
Image.fromarray(tex.clip(0,255).astype(np.uint8),'RGBA').save('w/hairtex.png'); bg=Image.new('RGB',(1024,1024),(150,150,150)); im=Image.open('w/hairtex.png'); bg.paste(im,(0,0),im); bg.save('shots/hairtex.jpg',quality=88)
