# Shapes the library's head to a portrait: python fit.py <picture> <out.npz> [picture of the check]
import sys; sys.path.insert(0,'lib'); from ras import *; from lmk import lmk; from PIL import Image,ImageDraw; from scipy.optimize import least_squares
SRC,OUT=sys.argv[1:3]; im=np.asarray(Image.open(SRC).convert('RGB')); H,W=im.shape[:2]; L=lmk(im,'dl/mp/face_landmarker.task'); z=np.load('w/ict.npz'); c=np.load('w/corr.npz'); V=z['V']; ID=z['ID'].astype(float); EXn=list(z['ex']); idx=c['idx']
pickx=[n for n in EXn if n.split('_')[0] in ('browDown','browInnerUp','browOuterUp','eyeBlink','eyeSquint','eyeWide','mouthSmile','mouthPress','jawOpen','mouthClose','mouthFrown','mouthPucker')]; EX=z['EX'][[EXn.index(n) for n in pickx]].astype(float)
irisp=np.arange(468,478); ok=np.ones(478,bool); ok[irisp]=False; wt=np.where(c['d']>.35,.25,1.)*np.clip(c['wt'],.1,1); oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]; wt[oval]*=.6; wt[[10,338,297,332,284,109,67,103,54]]*=.4; wt[irisp]=0
v0=V[idx]; bi=ID[:,idx]; be=EX[:,idx]; nI,nE=len(bi),len(be); s0=np.linalg.norm(L[263,:2]-L[33,:2])/np.linalg.norm(v0[263]-v0[33])
import os; RG=float(os.environ.get("RG","1.1"))
def shape(p): return v0+np.tensordot(p[7:7+nI],bi,1)+np.tensordot(p[7+nI:],be,1)
def proj(X,p):
    d=p[6]*100; f=np.exp(p[5])*s0*d; yaw,pit,rol=p[:3]*.1; P=cam(X,W,H,f,d,np.degrees(yaw),np.degrees(pit),(0,0,4),(p[3]*100,p[4]*100)); q=P[:,:2]-np.array([W/2,H/2]); r=np.array([[np.cos(rol),-np.sin(rol)],[np.sin(rol),np.cos(rol)]]); return np.c_[q@r.T+np.array([W/2,H/2]),P[:,2]]
def res(p): e=(proj(shape(p),p)[:,:2]-L[:,:2])/(s0*.10)*wt[:,None]; return np.r_[e.ravel(),p[7:7+nI]*RG,np.where(p[7+nI:]<0,20,3.5)*p[7+nI:],(p[6]-1.3)*6]
p0=np.zeros(7+nI+nE); p0[6]=1.3; m=L[:468,:2].mean(0); p0[3]=(m[0]-W/2)/100; p0[4]=(m[1]-H/2)/100; r=least_squares(res,p0,method='trf',max_nfev=25); p=r.x; e=np.linalg.norm(proj(shape(p),p)[:,:2]-L[:,:2],axis=1)[:468]/s0*10
print('miss mm: median %.2f p95 %.2f | yaw pitch roll %s | distance %.0f cm | biggest traits %.2f mean %.2f | looks %s'%(np.median(e),np.percentile(e,95),np.degrees(p[:3]*.1).round(1),p[6]*100,np.abs(p[7:7+nI]).max(),np.sqrt((p[7:7+nI]**2).mean()),{n:round(v,2) for n,v in zip(pickx,p[7+nI:]) if abs(v)>.12}))
full=V+np.tensordot(p[7:7+nI],ID,1); posed=full+np.tensordot(p[7+nI:],EX,1); np.savez(OUT,V=full,posed=posed,p=p,L=L,s0=s0,W=W,H=H,nI=nI)
if len(sys.argv)>3:
    Ta,k=tris(z['F']); M=z['M'][k]; mats=list(z['mats']); T=Ta[np.isin(M,[mats.index(x) for x in ('M_Face','M_BackHead','M_ScleraLeft','M_ScleraRight','M_IrisLeft','M_IrisRight')])]; N=normals(posed,T); P=proj(posed,p); i,b,zb=raster(P,T,W,H); n,mm=pick(N,T,i,b); l=np.array([-.35,.45,.82]); s=np.clip(n@(l/np.linalg.norm(l)),0,1)*.8+.2; g=np.where(mm[...,None],s[...,None]*np.array([222,190,170]),im*.35).astype(np.uint8); a=Image.fromarray(im.copy()); d=ImageDraw.Draw(a); q=proj(shape(p),p); [d.ellipse((x-1.5,y-1.5,x+1.5,y+1.5),fill=(0,255,120)) for x,y in q[:468,:2]]; mix=(im*.55+g*.45).astype(np.uint8)
    # side view of the plain head too
    N2=normals(full,T); out=[np.asarray(a),g,mix]
    for yaw in (-40,-88): P2=cam(full,W,H,p[6]*100*s0*.8,p[6]*100,yaw,0,(0,0,2)); i,b,zb=raster(P2,T,W,H); n,mm=pick(N2,T,i,b); a_=np.radians(-yaw); l=np.array([.35,.45,.82]); l/=np.linalg.norm(l); LL=np.array([l[0]*np.cos(a_)+l[2]*np.sin(a_),l[1],-l[0]*np.sin(a_)+l[2]*np.cos(a_)]); s=np.clip(n@LL,0,1)*.8+.2; out.append(np.where(mm[...,None],s[...,None]*np.array([222,190,170]),90).astype(np.uint8))
    im2=Image.fromarray(np.concatenate(out,1)); im2.resize((im2.width//2,im2.height//2),Image.LANCZOS).save(sys.argv[3],quality=88)
