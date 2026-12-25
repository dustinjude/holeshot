# Full, soft waves from a side parting: solid sheets of hair front and back on each side, looser locks over them, and a few flyaways.
# python waves.py <head.npz> <man.npz> <kit.npz or -> -> w/hair.npz (metres), w/hairtex.png, w/hair_nrm.png
import sys; sys.path.insert(0,'lib'); from headlib import *; from tilt import tilt; from scipy.spatial import cKDTree; from scipy.interpolate import PchipInterpolator,CubicSpline; from scipy import ndimage as nd
V=np.load(sys.argv[1])['V'][:11248]; m=np.load(sys.argv[2]); H=m['head'][:11248]; NH=np.nan_to_num(normals(H,T)); nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); rng=np.random.default_rng(7)
A4,_,_,_=np.linalg.lstsq(np.c_[tilt(V[:9409]),np.ones(9409)],H[:9409],rcond=None); tf=lambda P:np.c_[tilt(P),np.ones(len(P))]@A4
B=m['m2']; Tb,_=tris(m['Q2']); NB=normals(B,Tb); arm=m['W2'][:,[i for i,k in enumerate(m['names']) if 'ForeArm' in str(k) or 'Hand' in str(k)]].sum(1)<.3; hb=(B[:,1]<H[:,1].max()-.30)&arm; CP=np.r_[H,B[hb]]; CN=np.r_[NH,NB[hb]]
if sys.argv[3]!='-':
    KQ=np.load(sys.argv[3]); KF=KQ['F'][KQ['part']==0]; ku=np.unique(KF); KN=np.nan_to_num(normals(KQ['V'],KF))[ku]; kd,_=cKDTree(B).query(KQ['V'][ku]); kk=kd>.0035; CP=np.r_[CP,KQ['V'][ku][kk]]; CN=np.r_[CN,KN[kk]]
ct=cKDTree(CP)
def push(p,gap):
    d,i=ct.query(p,k=5); w=1/(d+2e-3)**2; w/=w.sum(1,keepdims=True); q=(CP[i]*w[...,None]).sum(1); n=nz((CN[i]*w[...,None]).sum(1)); s=((p-q)*n).sum(1); k=(np.linalg.norm(p-q,axis=1)<.07)|(s<0); return p+n*np.where(k,np.maximum(gap-s,0),0)[:,None],n
CH=np.array([0,H[:,1].max()-.115,H[np.argmax(H[:,1]),2]])
ml=V[:9409][np.abs(V[:9409,0])<1.2]; ml=ml[ml[:,1]>6]; ZT=np.linspace(ml[:,2].min()+.3,ml[:,2].max()-.3,20); YT=np.array([(lambda q:q[:,1].max() if len(q) else np.nan)(ml[np.abs(ml[:,2]-z)<1.3]) for z in ZT]); g_=~np.isnan(YT); top=lambda z:np.interp(z,ZT[g_],YT[g_])
PX=2.0; NC=7; NW=3.5    # where the parting is; locks across a sheet; waves down its length
KU=[0,.25,.5,.75,1.]
def keys(s):
    "control points of five locks from the front edge (0) to the middle of the back (1), side s: her right side sweeps over the brow, her left goes back over the ear"
    k=[]
    k.append([[PX,top(8.4)+.05,8.6],[-1.2,11.2,10.6],[-4.4,9.5,10.5],[-6.2,6.6,9.9],[-6.9,2.6,9.4],[-7.4,-2.2,8.9],[-7.9,-7.6,7.6],[-7.3,-13.6,7.4],[-6.1,-20,10.2],[-5.2,-27,12.4],[-5.6,-34,13.4]] if s<0 else [[PX,top(8.4)+.05,8.6],[4.2,11.0,9.6],[6.0,8.9,9.0],[7.0,5.6,7.9],[8.0,1.4,6.8],[8.7,-3.2,6.3],[9.2,-8.4,5.8],[8.5,-14,6.4],[7.2,-20.5,9.8],[6.2,-27.5,12.2],[6.4,-34,13.2]])
    k.append([[PX*.95,top(3.6)+.1,3.6],[PX+s*3.4,14.0,4.4],[s*7.8,11.2,4.8],[s*10.2,6.6,4.4],[s*11.6,1.2,4.0],[s*12.3,-4.4,3.6],[s*12.2,-9.6,3.4],[s*11.8,-14.2,3.6],[s*11.2,-20.5,7.2],[s*10.4,-27.5,10.4],[s*9.8,-34.5,12.0]])
    k.append([[PX*.8,top(-.6)+.1,-.6],[PX+s*3.2,14.4,-1.0],[s*8.0,11.4,-1.6],[s*10.8,6.6,-2.2],[s*12.4,.8,-2.8],[s*13.2,-4.6,-3.2],[s*13.6,-9.4,-3.0],[s*14.2,-13.4,-2.0],[s*14.8,-18,.4],[s*14.4,-25,4.5],[s*13.6,-32.5,8.5]])
    k.append([[PX*.5,top(-4.0)+.1,-4.0],[PX*.5+s*2.8,13.8,-5.4],[s*6.2,10.8,-7.4],[s*8.4,5.6,-9.0],[s*9.5,.4,-9.8],[s*9.9,-5,-10.3],[s*10.1,-10.4,-10.9],[s*10.4,-16,-11.7],[s*10.4,-22.5,-12.8],[s*9.8,-29.5,-13.4],[s*9.0,-36.5,-13.6]])
    k.append([[-s*.5,top(-6.6)+.1,-6.6],[-s*1.0,11.8,-9.8],[-s*1.6,8.2,-12.0],[-s*2.0,3.6,-13.0],[-s*2.2,-1.4,-13.2],[-s*2.4,-6.6,-13.0],[-s*2.5,-12,-12.8],[-s*2.6,-17.5,-13.0],[-s*2.6,-23.5,-13.8],[-s*2.5,-30.5,-14.4],[-s*2.3,-37.5,-14.6]])
    return np.array(k,float)
def kback(s):
    "the back sheet: the same lock at the side, but it goes behind the shoulder"
    k=keys(s); k[2,6:]=[[s*11.6,-9.4,-6.8],[s*12.0,-15,-9.8],[s*12.0,-21.5,-12.6],[s*11.6,-28.5,-13.4],[s*10.8,-35,-13.6]]; k[2,5]=[s*11.8,-4.4,-4.8]; return k
phi=lambda u:1.1*np.sin(u*5.1+.6)+1.6*u; wav=lambda u,v:np.sin(2*np.pi*NW*v+phi(u)); clump=lambda u,v:NC*u+.50*ss(.12,.45,v)*(1+.25*ss(.6,1,v))*wav(u,v)+.12*np.sin(9*v+u*7)
def prof(c): return np.abs(np.sin(np.pi*c))**.6          # a lock's rounded back, 0 in the grooves
end=np.random.default_rng(5).uniform(.93,1.0,NC+3)
def sheet(K,ua,ub,nu,nv,out,amp,ln,seedph,sc=1.,gu=(0,1)):
    u=np.linspace(ua,ub,nu+1); v=np.linspace(0,1,nv+1)**1.0; ks=PchipInterpolator(KU,K,axis=0)(u); G=[]
    for g in ks:
        t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(g,axis=0),axis=1))]; c=CubicSpline(t,g); f=np.linspace(0,t[-1]*ln,240); x=c(f); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(x,axis=0),axis=1))]; G.append(np.stack([np.interp(v*L[-1],L,x[:,q]) for q in range(3)],-1))
    X=tf(np.array(G).reshape(-1,3)).reshape(nu+1,nv+1,3); vv=np.tile(v,nu+1); ed_=np.repeat(gu[0]+(gu[1]-gu[0])*(u-u[0])/max(u[-1]-u[0],1e-9),nv+1) if nu>4 else np.full(len(vv),.5); eg=1-(1-ss(0,.20,np.repeat(u,nv+1)))*ss(.55,.30,vv)*.8 if nu>4 else 1.; gap=(np.interp(vv,[0,.05,.12,.3,.7,1],[.001,.006,.012,.014,.015,.017])+out*ss(0,.22,vv))*eg
    for _ in range(3):
        X=push(X.reshape(-1,3),gap)[0].reshape(X.shape); Y=X.copy(); Y[:,1:-1]=.5*X[:,1:-1]+.25*(X[:,:-2]+X[:,2:]); Z=Y.copy(); Z[1:-1,2:]=.6*Y[1:-1,2:]+.2*(Y[:-2,2:]+Y[2:,2:]); X=Z
    tv=nz(np.gradient(X,axis=1)); tu=nz(np.gradient(X,axis=0)); n=nz(np.cross(tu,tv)); o=X-CH; o[...,1]*=.3; n*=np.sign((n*o).sum(-1).mean()); su=nz(np.cross(tv,n)); su*=np.sign((su*tu).sum(-1).mean())
    uu=((u-ua)/(ub-ua))[:,None]*np.ones(nv+1); uu=gu[0]+(gu[1]-gu[0])*uu; w=v[None]*np.ones((nu+1,1)); ramp=ss(.08,.42,w)*(1+.35*w); a=wav(uu+seedph,w); X=X+n*(out*0+amp*ramp*(.75*np.cos(2*np.pi*NW*w+phi(uu+seedph)+.9)+.25)+ (.0045+.003*w)*sc*.35*ss(.05,.3,w)*(prof(clump(uu,w))-.6))[...,None]+su*(amp*.95*ramp*a)[...,None]
    X=push(X.reshape(-1,3),np.maximum(np.maximum(gap*.35,.011*ss(.45,.75,vv)),out*.6*ss(0,.22,vv)+.011*ss(.45,.75,vv)*(out>0)))[0].reshape(X.shape); return X,uu,w
P_,N_,U_,C_,I_=[],[],[],[],[]; b0=0
def add(X,uv,ao,flip,oo=.55):
    global b0
    a,b,_=X.shape; i=np.arange(a*b).reshape(a,b); q=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4); f=np.r_[q[:,[0,1,2]],q[:,[0,2,3]]]; p=X.reshape(-1,3); fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]); o=p[f].mean(1)-CH; o[:,1]*=.3
    if (fn*o).sum()<0: f=f[:,[0,2,1]]
    N=np.nan_to_num(normals(p,f)); o=nz((p-CH)*[1,.35,1]); N=nz((1-oo)*N+oo*o); P_.append(p); N_.append(N); U_.append(uv.reshape(-1,2)); C_.append(np.broadcast_to(ao,(a,b)).reshape(-1)); I_.append(f+b0); b0+=len(p)
AT=2048; IN,OU=(4,868),(876,1740)
for s in (-1,1):
    for K,(ua,ub),w0 in ((keys(s),(0,.53),0),(kback(s),(.47,1.0),1)):
        for lay,(x0,x1) in (('in',IN),('out',OU)):
            inn=lay=='in'; X,uu,w=sheet(K,ua,ub,20 if inn else 18,44 if inn else 40,0 if inn else .0095,.0110 if inn else .0115,.95 if inn else 1.0,0 if inn else .025,1. if inn else 1.25); tu=uu if s>0 else 1-uu; tu=uu
            ao=(.74+.16*w if inn else np.interp(w,[0,.1,.4,1],[.72,.88,1,1.05]))*(.93+.07*prof(clump(uu,w))); add(X,np.stack([(x0+(x1-x0)*tu)/AT,w],-1),ao,s)
# flyaways and loose curls round the outside
def lock(K,u,wd,out,amp,ln,col):
    X,uu,w=sheet(K,u-.004,u+.004,2,26,out,amp,ln,rng.random(),0.); c=X[1]; tv=nz(np.gradient(c,axis=0)); o=nz((c-CH)*[1,.1,1]); sd=nz(np.cross(o,tv)); tw=rng.normal()*.5+.5*np.sin(np.linspace(0,7,27)+rng.random()*6); sd=sd*np.cos(tw)[:,None]+o*np.sin(tw)[:,None]; h=wd*np.interp(np.linspace(0,1,27),[0,.2,.7,1],[.4,1,1,.5]); X=np.stack([c-sd*h[:,None],c+sd*h[:,None]],0); add(X,np.stack([np.array([[col[0]],[col[1]]])/AT*np.ones((1,27)),np.ones((2,1))*np.linspace(0,1,27)],-1),1.0,1,1.)
for s in (-1,1):
    for u in (): lock(keys(s),u+rng.normal()*.012,.020*rng.uniform(.8,1.2),.013+.006*rng.random(),.014,rng.uniform(.92,1.04),(1748,1910))
    for u in (): lock(kback(s),u+rng.normal()*.012,.020*rng.uniform(.8,1.2),.013+.006*rng.random(),.014,rng.uniform(.92,1.04),(1748,1910))
P,N2,U,C,I=map(np.concatenate,(P_,N_,U_,C_,I_)); np.savez('w/hair.npz',P=P,N=N2,UV=U,AO=C,I=I); print('hair triangles',len(I),'lowest',P[:,1].min().round(2),'widest',np.ptp(P[:,0]).round(2))
if len(sys.argv)>4: sys.exit()
# ---- the picture on the sheets: strands that follow the same waves, dark in the grooves, a soft sheen on each crest
HH=1024; rg=np.random.default_rng(3)
def noise1(q,seed,per=4096): t=np.random.default_rng(seed).random(per); i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f); return t[i%per]*(1-f)+t[(i+1)%per]*f
def panel(Wp,kind):
    u=(np.arange(Wp*2)+.5)/(Wp*2); v=(np.arange(HH*2)+.5)/(HH*2); uu,vv=np.meshgrid(u,v); c=clump(uu,vv)+(0 if kind=='in' else .5); k=np.floor(c); f=c-k-.5; e=end[(k.astype(int))%len(end)]; e=e if kind=='in' else e*rg.uniform(.97,1.0); tip=np.clip((e-vv)/(.11 if kind=='in' else .17),0,1)**.6; pinch=.62+.38*tip; q=(k*37.7+f/pinch*22); n1=noise1(q*1.0+vv*1.2,11); n2=noise1(q*3.1+vv*2.5,12); n3=noise1(q*8.3+vv*4,13); st=.45*n1+.35*n2+.20*n3; body=prof(c); g=ss(.0,.75,body)
    wv=np.cos(2*np.pi*NW*vv+phi(uu)+.9)*ss(.1,.4,vv); L=(.74+.32*g)*(.55+.95*st)*(1+.62*wv*(.5+.5*g)+.55*np.exp(-((vv-.13-.02*n1)/.05)**2)); warm=np.clip(ss(.25,1.0,vv)*.75+(n2-.5)*.5,0,1)[...,None]; col=(np.array([31,25,24.])*(1-warm)+np.array([46,34,30.])*warm)*L[...,None]*1.22
    if kind=='in': wid=np.interp(vv,[0,.35,.6,1],[1,1,1,.92])*.5; ed=uu; a=ss(-.012,.012,ed-.03*ss(.3,.6,vv)*(n1+.6*n2)*1.3)*0+1; a=np.where(vv<.30,1,ss(-.10,.10,(ed-.045*ss(.3,.55,vv)*(.3+n1+.5*n2))*14)); a=a*ss(-.10,.10,(wid*tip**.6+(n2-.5)*.10-np.abs(f))*3+(1-ss(.80,.93,vv))*2)*ss(-.02,.02,e+.02*(n2-.5)-vv)
    else: wid=np.interp(vv,[0,.12,.4,.8,1],[.72,.72,.68,.62,.54]); wid=wid*(1+(noise1(k*3.3+7,21)-.5)*ss(.45,.85,vv)); a=ss(-.10,.10,wid*tip**.7+(n2-.5)*.15+(n3-.5)*.05-np.abs(f)); a=a*ss(-.10,.10,(uu-.03*(.2+n1+.5*n2))*14)*ss(-.02,.02,e+.02*(n2-.5)-vv)*ss(0,.02,vv)
    h=1.6*st+2.2*g*(kind=='in')*.6; dn=lambda x:nd.zoom(x,1,order=1).reshape(HH,2,Wp,2,-1).mean((1,3)); aa=dn(a); return (dn(col*a[...,None])/np.maximum(aa,1e-3)),aa[...,0],dn(h)[...,0]
tex=np.zeros((HH,AT,4),np.float32); tex[...,:3]=(32,27,27); Hh=np.zeros((HH,AT),np.float32)
for kind,(x0,x1) in (('in',IN),('out',OU)):
    c,a,h=panel(x1-x0,kind); lb_,_=nd.label(a>.52); ok_=np.isin(lb_,np.setdiff1d(np.unique(lb_[:int(HH*.12)]),[0])); a=np.where(nd.binary_dilation(ok_,iterations=3),a,0); c=np.where(a[...,None]>.02,c,np.array([32,27,27.])); tex[:,x0:x1,:3]=c; tex[:,x0:x1,3]=a*255; Hh[:,x0:x1]=h
# thin loose lock
Wp=162; S4=4; y=np.arange(HH); a=np.zeros((HH,Wp*S4),np.float32); col=np.zeros((HH,Wp*S4,3),np.float32); xs=np.arange(Wp*S4)+.5
for j in range(70):
    x0=rg.normal()*.17; ph=rg.normal()*.5; t=y/HH; xc=(.5+x0*np.interp(t,[0,.2,.8,1],[.6,1,.9,.5])+.10*np.sin(t*6.28*2.3+ph))*Wp*S4; e=rg.uniform(.75,1)*HH; w=rg.uniform(2.0,4.2)*S4*np.clip((e-y)/(HH*.25),0,1)**.7; d=np.abs(xs[None]-xc[:,None]); cov=np.clip(w[:,None]*.5+.5-d,0,1); br=rg.uniform(.6,1.25); warm=np.clip(t*.8+rg.normal()*.12,0,1)[:,None]; cc=(np.array([34,28,27.])*(1-warm)+np.array([50,38,33.])*warm)*br; col=col*(1-cov[...,None])+cc[:,None]*cov[...,None]; a=np.maximum(a,cov)
a_=a.reshape(HH,Wp,S4).mean(-1); c_=(col*a[...,None]).reshape(HH,Wp,S4,3).mean(2)/np.maximum(a_,1e-3)[...,None]; tex[:,1748:1910,:3]=np.where(a_[...,None]>.02,c_,np.array([32,27,27.])); tex[:,1748:1910,3]=a_*255
import os; ls_=np.asarray(Image.open('w/strands2.png' if os.path.exists('w/strands2.png') else '../vale/w/strands2.png')).astype(np.float32); tex[:,1920:2048]=ls_[:,896:]
Image.fromarray(tex.clip(0,255).astype(np.uint8),'RGBA').save('w/hairtex.png'); Hs=nd.gaussian_filter(Hh,(.8,.6))*3.2; nt=nz(np.stack([-nd.sobel(Hs,1)/8,nd.sobel(Hs,0)/8,np.ones_like(Hs)],-1)); Image.fromarray(((nt*.5+.5)*255).round().astype(np.uint8)).save('w/hair_nrm.png'); bg=Image.new('RGB',(2048,1024),(150,150,150)); im=Image.open('w/hairtex.png'); bg.paste(im,(0,0),im); bg.save('shots/hairtex.jpg',quality=88)

