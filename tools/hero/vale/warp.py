# After the fit: nudge the face the last millimetre so lids, lips and nostrils sit exactly on the portrait's. python warp.py <fit.npz> <picture> <out.npz> <check.jpg>
import sys; sys.path.insert(0,'lib'); from ras import *; from lmk import lmk; from PIL import Image,ImageDraw; from scipy.interpolate import RBFInterpolator
FIT,PIC,OUT,CHK=sys.argv[1:5]; q=np.load(FIT); z=np.load('w/ict.npz'); c=np.load('w/corr.npz'); p=q['p']; W,H=int(q['W']),int(q['H']); s0=float(q['s0']); im=Image.open(PIC).convert('RGB'); k=im.width/W; L=lmk(np.asarray(im),'dl/mp/face_landmarker.task')/k; V=q['posed'].copy(); idx=c['idx']
d=p[6]*100; f=np.exp(p[5])*s0*d; yaw,pit,rol=p[:3]*.1
def Rm(): 
    a,b=yaw,pit; Ry=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]); Rz=np.array([[np.cos(-rol),-np.sin(-rol),0],[np.sin(-rol),np.cos(-rol),0],[0,0,1]]); return Rz@Rx@Ry
R=Rm(); c0=np.array([0,0,4.]); sh=p[3:5]*100
def proj(X,k=1.): 
    Y=(X-c0)@R.T; w=1/(d-Y[:,2]); x=f*Y[:,0]*w; y=-f*Y[:,1]*w; cr,sr=np.cos(rol),np.sin(rol); x0,y0=x,y
    return np.c_[(W/2+x0)*k+0,(H/2+y0)*k+0,w]
# same camera as the fit: the shift is applied before the roll there
def projfit(X,k=1.):
    P=cam(X,W,H,f,d,np.degrees(yaw),np.degrees(pit),(0,0,4),tuple(sh)); u=P[:,:2]-np.array([W/2,H/2]); r=np.array([[np.cos(rol),-np.sin(rol)],[np.sin(rol),np.cos(rol)]]); return np.c_[(u@r.T+np.array([W/2,H/2]))*k,P[:,2]]
oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
use=np.array([i for i in range(468) if c['d'][i]<.35]); jaw=set(oval)
for it in range(3):
    X=V[idx[use]]; P=projfit(X); e=L[use,:2]-P[:,:2]; r=np.array([[np.cos(rol),np.sin(rol)],[-np.sin(rol),np.cos(rol)]]); e=e@r.T; cmx=e[:,0]/(f*P[:,2]); cmy=-e[:,1]/(f*P[:,2]); D=np.c_[cmx,cmy,0*cmx]
    a,b=yaw,pit; Ry=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]); D=D@(Rx@Ry)
    m=np.linalg.norm(D,axis=1); D*=np.minimum(1,.45/np.maximum(m,1e-9))[:,None]; wing={129,358,49,279,48,278,64,294,98,327,102,331,115,344,131,360,198,420,203,423,206,426,209,429,217,437,219,439,220,440,235,455,240,460,75,305,59,289,166,392,79,309,218,438,237,457,44,274}; sm=np.where([i in jaw for i in use],3.,np.where([i in wing for i in use],1.2,.05))
    if it==0: print('before mm: median %.2f p95 %.2f'%(np.median(m)*10,np.percentile(m,95)*10))
    anchors=V[np.random.default_rng(0).choice(np.where((V[:26719,2]<1)&(np.arange(len(V))<11248))[0],250,replace=False)]
    f_=RBFInterpolator(np.r_[X,anchors],np.r_[D,np.zeros((250,3))],kernel='thin_plate_spline',smoothing=np.r_[sm,np.full(250,.02)]*.5); dv=f_(V); fall=np.clip((V[:,2]+1)/4,0,1); fall=fall*fall*(3-2*fall); V+=dv*fall[:,None]
P=projfit(V[idx[use]]); m=np.linalg.norm(L[use,:2]-P[:,:2],axis=1)/s0*10; inner=np.array([i not in jaw for i in use]); print('after mm: median %.2f p95 %.2f'%(np.median(m[inner]),np.percentile(m[inner],95)))
np.savez(OUT,V=V,yaw=yaw,pit=pit,rol=rol,f=f,d=d,sh=sh,W=W,H=H,s0=s0,L=L)
Ta,kk=tris(z['F']); M=z['M'][kk]; mats=list(z['mats']); T=Ta[np.isin(M,[mats.index('M_Face')])]; big=np.asarray(im); s=1.5 if k<1.2 else 1; P=projfit(V,k); N=normals(V,T); i,b,zb=raster(P,T,im.width,im.height)
a=im.copy(); dr=ImageDraw.Draw(a); vis=np.zeros(len(T),bool); vis[np.unique(i[i>=0])]=True
for t in T[vis]:
    for x,y in ((0,1),(1,2)): dr.line([tuple(P[t[x],:2]),tuple(P[t[y],:2])],fill=(0,255,140),width=1)
def crop(cx,cy,w,h): return a.crop((int(cx-w/2),int(cy-h/2),int(cx+w/2),int(cy+h/2))).resize((900,int(900*h/w)),Image.LANCZOS)
e1=L[[33,133],:2].mean(0)*k; e2=L[[362,263],:2].mean(0)*k; mo=L[[61,291],:2].mean(0)*k; no=L[[1,2],:2].mean(0)*k; o=Image.new('RGB',(1800,1100)); o.paste(crop(*e1,130*k,80*k),(0,0)); o.paste(crop(*e2,130*k,80*k),(900,0)); o.paste(crop(*mo,210*k,126*k),(0,554)); o.paste(crop(*no,180*k,108*k),(900,554)); o.save(CHK,quality=88)
