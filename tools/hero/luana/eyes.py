# Eyes and lashes fitted to the lids: python eyes.py <head.npz> <picture> <out.npz>
import sys; sys.path.insert(0,'lib'); from headlib import *; from lmk import lmk; from scipy.interpolate import CubicSpline; from scipy.optimize import least_squares
HD,PIC,OUT=sys.argv[1:4]; C=Cam(HD); V=C.V; c=np.load('w/corr.npz'); idx=c['idx']; nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9); im=np.asarray(Image.open(PIC).convert('RGB')).astype(np.float32); k=im.shape[1]/C.W; L=C.L[:,:2]
LID={0:([33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133],468),1:([263,466,388,387,386,385,384,398,362],[263,249,390,373,374,380,381,382,362],473)}; R=1.22; out={}; E=C.eye()
def curve(ix,n): P=V[idx[ix]]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; return CubicSpline(s/s[-1],P)(np.linspace(0,1,n))
A,B=C.yaw,C.pit
def ray(p):   # from a place in the picture to a direction in head space
    u=p-np.array([C.W/2,C.H/2]); r=np.array([[np.cos(C.rol),np.sin(C.rol)],[-np.sin(C.rol),np.cos(C.rol)]]); u=u@r.T-np.array(C.sh); d=np.array([u[0]/C.f,-u[1]/C.f,-1.]); Ry=np.array([[np.cos(A),0,np.sin(A)],[0,1,0],[-np.sin(A),0,np.cos(A)]]); Rx=np.array([[1,0,0],[0,np.cos(B),-np.sin(B)],[0,np.sin(B),np.cos(B)]]); return nz(d@(Rx@Ry))
t=C.proj(V[idx[[1]]]); 
prof=[]
for e,(up,lo,ir) in LID.items():
    U,D=curve(up,25),curve(lo,25); d=ray(L[ir]); P=np.r_[U[4:-7],D[4:-7]]; g=nz(np.array([(-.02 if e==0 else .02),-.035,1.])); lc=(U[12]+D[12])/2; lc[1]=.55*U[12,1]+.45*D[12,1]; s=least_squares(lambda q:np.linalg.norm(P-(lc-[0,0,q[0]]),axis=1)-(R+.045),[1.1],loss='soft_l1',f_scale=.05); ce=lc-np.array([0,0,s.x[0]]); X=ce+g*R; res=(np.linalg.norm(P-ce,axis=1)-R)*10
    # any skin that would dip into the eye is moved out to rest on it
    sk=np.arange(9409); v=V[sk]-ce; ds=np.linalg.norm(v,axis=1); near=(ds<R+.25)&(v[:,2]>.15); want=np.maximum(ds,R+.03+.03*np.clip((R+.25-ds)/.25,0,1)); V[sk[near]]=ce+v[near]/ds[near,None]*want[near,None]; print('lid points moved out',int((want[near]-ds[near]>1e-4).sum()),'most mm %.1f'%((want[near]-ds[near]).max()*10))
    ri=np.mean([np.linalg.norm(L[ir+j]-L[ir]) for j in (1,2,3,4)]); rw=ri/C.f/ C.proj(E[None]*0+ce[None])[0,2]; print('eye',e,'centre',ce.round(2),'lid gap mm %.1f..%.1f'%(res.min(),res.max()),'gaze',g.round(3),'iris radius cm %.3f'%rw); out['c%d'%e]=ce; out['g%d'%e]=g; out['r%d'%e]=rw
    # colour from the middle outwards, from the picture
    yy,xx=np.mgrid[-60:61,-60:61]*(ri*k*1.25/60); s_=samp(im,L[ir,0]*k+xx,L[ir,1]*k+yy); rr=np.hypot(xx,yy)/(ri*k); m=(yy>-ri*k*.25); prof.append([np.median(s_[m&(np.abs(rr-q)<.035)],axis=0) for q in np.linspace(0,1.2,25)])
prof=np.array(prof); PR=prof.mean(0); print('iris colours',PR[::4].round(0).tolist())
g=nz(out['g0']*np.array([-1,1,1])+out['g1']); g=np.array([.02,0,1.]) if False else g
# the picture of an eye, straight on: middle is the pupil, the rim is well behind the lids
n=512; TH=78.; yy,xx=np.mgrid[0:n,0:n]+.5; x,y=(xx/n-.5)*2,(yy/n-.5)*2; r=np.hypot(x,y); th=r*TH; an=np.arctan2(y,x); ti=np.degrees(np.arcsin(np.clip(np.mean([out['r0'],out['r1']])/R,0,.6))); q=th/ti; rng=np.random.default_rng(3)
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
def polar(na,nr,sa,sr): a=gf(rng.normal(size=(nr,na)),(sr,sa),mode=('nearest','wrap')); a/=a.std(); return mc(a,[np.clip(q*nr/1.1,0,nr-1),((an+np.pi)/(2*np.pi)*na)%na],order=1,mode='wrap')
fib=polar(720,64,1.3,9)*.6+polar(360,64,1.6,14)*.4; crypt=polar(90,40,2,4); base=np.stack([np.interp(q,np.linspace(0,1.2,25),PR[:,i]) for i in range(3)],-1); lum=base.mean(-1,keepdims=True)
pup=.36; smo=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); ring=np.interp(q,[pup,pup+.10,.62,.86,1.0,1.06],[.62,1.12,1.0,.80,.42,.40]); tone=np.array([78,47,30.])*ring[...,None]*(1+.24*fib[...,None]*smo(pup,pup+.12,q)[...,None]+.08*crypt[...,None]); amber=np.array([104,62,34.]); wa=(1-smo(pup+.04,pup+.34,q))[...,None]*.45; tone=tone*(1-wa)+amber*wa*ring[...,None]*(1+.22*fib[...,None]); iris=tone*smo(pup-.03,pup+.035,q)[...,None]+np.array([9,8,8.])*(1-smo(pup-.03,pup+.035,q)[...,None])
v=gf(rng.normal(size=(n,n)),2.2); v=np.abs(v/v.std()); vein=np.clip(1-v*9,0,1)*gf(np.clip(rng.normal(size=(n,n)),0,9),10); vein=vein/vein.max(); scl=np.array([214,204,197.])*(1-.10*smo(1.2,2.6,q))[...,None]-vein[...,None]*np.array([6,46,48.])*smo(1.35,2.2,q)[...,None]*1.2; scl-=np.array([4,26,28.])*(smo(1.9,2.9,q)*np.abs(np.cos(an)))[...,None]
e=smo(.93,1.09,q)[...,None]; o=iris*(1-e)+scl*e; hl=np.exp(-(((x+.085)/.040)**2+((y+.105)/.050)**2)**2)[...,None]; o=o*(1-.80*hl)+np.array([232,238,245.])*.80*hl; hl2=np.exp(-(((x-.10)/.06)**2+((y-.13)/.04)**2))[...,None]*.12; o+=hl2*140; o=gf(np.clip(o,0,255),(.6,.6,0)); o[:34,:34]=[226,216,198]; o[:34,-34:]=[186,92,90]; o[-34:,-34:]=[70,20,20]; Image.fromarray(o.astype(np.uint8)).save('w/eye.png')
# eyeballs with a cornea
an_=np.radians([0,4,9,14,19,24,28,32,37,44,53,64,77]); ns=22; P_,N_,T_,S_,I_=[],[],[],[],[]; b0=0
for e_ in (0,1):
    ce=out['c%d'%e_]; ax=nz(np.array([(out['g0'][0]+out['g1'][0])/2*0,out['g%d'%e_][1]*.92,1.])); u=nz(np.cross([0,1,0],ax)); w=np.cross(ax,u); lim=np.radians(ti*1.12); rad=np.where(an_<lim,R+.115*(1-(an_/lim)**2)**1.0*np.cos(an_),R); ph=np.arange(ns)/ns*2*np.pi; D=(np.sin(an_)[:,None,None]*(np.cos(ph)[None,:,None]*u+np.sin(ph)[None,:,None]*w)+np.cos(an_)[:,None,None]*ax); X=ce+D*rad[:,None,None]; m,_,_=D.shape; X=X.reshape(-1,3); i=np.arange(m*ns).reshape(m,ns)+b0; j=np.roll(i,-1,1); tr=np.r_[np.stack([i[:-1],i[1:],j[1:]],-1).reshape(-1,3),np.stack([i[:-1],j[1:],j[:-1]],-1).reshape(-1,3)]; tr=tr[~((tr<ns+b0).sum(1)>=2)|((tr<ns+b0).sum(1)==1)] if False else tr
    tl=tr-b0; fn=np.cross(X[tl[:,1]]-X[tl[:,0]],X[tl[:,2]]-X[tl[:,0]]); N=np.zeros_like(X); [np.add.at(N,tl[:,q_],fn) for q_ in range(3)]; N=nz(N); N[:ns]=ax; s=np.sign((N*(X-ce)).sum()); 
    if s<0: N=-N; N[:ns]=ax; tr=tr[:,[0,2,1]]
    uv=np.stack([.5+.5*(np.degrees(an_)/TH)[:,None]*np.cos(ph)[None],.5-.5*(np.degrees(an_)/TH)[:,None]*np.sin(ph)[None]],-1).reshape(-1,2); up,lo,_=LID[e_]; U,D_=curve(up,40),curve(lo,40); du=np.linalg.norm(X[:,None]-U[None],axis=-1).min(1); dl=np.linalg.norm(X[:,None]-D_[None],axis=-1).min(1); mid=U[20]; above_=X[:,1]>np.interp(X[:,0],np.sort(U[:,0]),U[np.argsort(U[:,0]),1])-.02; below_=X[:,1]<np.interp(X[:,0],np.sort(D_[:,0]),D_[np.argsort(D_[:,0]),1])+.02; sh=np.interp(du,[0,.12,.32,.6],[.34,.55,.86,1.0])*np.interp(dl,[0,.10,.25],[.62,.85,1.0]); sh[above_]=.30; sh[below_]=.5
    P_.append(X);N_.append(N);T_.append(uv);S_.append(sh);I_.append(tr);b0+=len(X)
out.update(P=np.concatenate(P_),N=np.concatenate(N_),UV=np.concatenate(T_),AO=np.concatenate(S_),I=np.concatenate(I_))
# lashes: one strip a lid, bent up and out, drawn in the last column of the hair picture
LP,LN,LU,LI=[],[],[],[]; b0=0
for e_ in (0,1):
    ce=out['c%d'%e_]
    for top,ix in ((1,LID[e_][0]),(0,LID[e_][1])):
        Q=curve(ix,13); s=np.linspace(0,1,13); ln=(.50 if top else .20)*np.interp(s,[0,.12,.45,.85,1],[.95,1.05,1.0,.62,.25])   # longest towards the outside
        rad=nz(Q-ce); out_=nz(Q-Q.mean(0))*np.array([1,0,0])*.35; upv=np.array([0,1. if top else -1.,0]); rows=[Q+rad*.02,Q+rad*.02+nz(rad*1.0+upv*.05+out_)*(ln*.5)[:,None],Q+rad*.02+nz(rad*1.0+upv*.55+out_)*(ln*.95)[:,None]]; X=np.stack(rows,1); v=(0.02+.46*s) if top else (.52+.46*s); uv=np.stack([np.tile(.875+.125*np.array([.03,.5,.97]),(13,1)),np.tile(v[:,None],(1,3))],-1); i=np.arange(39).reshape(13,3)+b0; LI.append(np.r_[np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]); LP.append(X.reshape(-1,3)); LN.append(np.repeat(rad,3,0)); LU.append(uv.reshape(-1,2)); b0+=39
q_=dict(np.load(HD)); q_['V']=V; np.savez(HD.replace('.npz','e.npz'),**q_); out.update(LP=np.concatenate(LP),LN=np.concatenate(LN),LUV=np.concatenate(LU),LI=np.concatenate(LI)); np.savez(OUT,**out); print('eye triangles',len(out['I']),'lash triangles',len(out['LI']))
# lash picture into the strands
a=np.asarray(Image.open('w/strands.png')).astype(np.float32).copy(); a[:,896:]=0; ss_=4; can=np.zeros((1024*ss_,128*ss_),np.float32); xs=np.arange(128*ss_)+.5; rg=np.random.default_rng(8)
for top,(y0,y1,nn) in ((1,(10,502,86)),(0,(522,1014,52))):
    for j in range(nn):
        y=(y0+(y1-y0)*(j+rg.random())/nn)*ss_; ln=rg.uniform(.62,1.)*122*ss_; sw=((j/nn)-.45)*(-150 if top else -110)*ss_+rg.normal()*14*ss_; t=np.clip(xs/ln,0,1); yy=y+sw*t**1.7*.35; wd=np.where(xs<ln,(3.6 if top else 2.7)*ss_*(1-t)**.65+.5*ss_,0); lo=int(max(0,yy.min()-wd.max())); hi=int(min(can.shape[0],yy.max()+wd.max()+2)); Y=np.arange(lo,hi)[:,None]+.5; can[lo:hi]=np.maximum(can[lo:hi],np.clip(wd[None]/2+.5-np.abs(Y-yy[None]),0,1))
can=can.reshape(1024,ss_,128,ss_).mean((1,3)); a[:,896:,:3]=np.array([26,20,17]); a[:,896:,3]=can*255; Image.fromarray(a.astype(np.uint8),'RGBA').save('w/strands2.png')
