import sys,numpy as np; from ras import *; from PIL import Image
z=np.load('w/ict.npz'); mats=list(z['mats']); FQ=z['F']; FTQ=z['FT']; UV0=z['T']
SK=np.r_[np.arange(0,9230),np.arange(9230,11144)]      # skin: face, then head and neck
def huv():
    "one square map for the whole head: the face above, scalp and neck below"
    U=UV0.copy(); b=np.unique(FTQ[9230:11144]); a=np.unique(FTQ[:9230]); lo,hi=U[b].min(0),U[b].max(0); q=np.zeros_like(U); q[a]=np.c_[U[a,0],.3+.7*U[a,1]]; q[b]=np.c_[.004+(U[b,0]-lo[0])/(hi[0]-lo[0])*.992,.003+(U[b,1]-lo[1])/(hi[1]-lo[1])*.291]; return q
HUV=huv(); T,Tk=tris(FQ[SK]); TT,_=tris(FTQ[SK])
import numpy as _n
_a=FQ[SK]; _g=_n.concatenate([_a[:,[0,1,2]],_a[:,[0,2,3]]]); _ok=(_g[:,0]!=_g[:,1])&(_g[:,1]!=_g[:,2])&(_g[:,0]!=_g[:,2]); _b=FTQ[SK]; T=_g[_ok]; TT=_n.concatenate([_b[:,[0,1,2]],_b[:,[0,2,3]]])[_ok]
def texels(n):
    P=np.c_[HUV[:,0]*n,(1-HUV[:,1])*n,np.ones(len(HUV))]; i,b,_=raster(P,TT,n,n); return i,b
def at(A,i,b): return pick(A,T,i,b)[0]
class Cam:
    "the portrait's camera"
    def __init__(s,f): q=np.load(f); s.__dict__.update({k:q[k] for k in ('V','L')}); [setattr(s,k,float(q[k])) for k in ('yaw','pit','rol','f','d','s0')]; s.sh=tuple(q['sh']); s.W,s.H=int(q['W']),int(q['H'])
    def proj(s,X,k=1.):
        P=cam(X,s.W,s.H,s.f,s.d,np.degrees(s.yaw),np.degrees(s.pit),(0,0,4),s.sh); u=P[:,:2]-np.array([s.W/2,s.H/2]); r=np.array([[np.cos(s.rol),-np.sin(s.rol)],[np.sin(s.rol),np.cos(s.rol)]]); return np.c_[(u@r.T+np.array([s.W/2,s.H/2]))*k,P[:,2]]
    def eye(s):
        a,b=s.yaw,s.pit; Ry=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]); return np.array([0,0,4])+np.array([0,0,s.d])@(Rx@Ry)
def samp(im,x,y):
    "bilinear"
    h,w=im.shape[:2]; x=np.clip(x-.5,0,w-1.001); y=np.clip(y-.5,0,h-1.001); a,b=x.astype(int),y.astype(int); u,v=(x-a)[...,None],(y-b)[...,None]; return im[b,a]*(1-u)*(1-v)+im[b,a+1]*u*(1-v)+im[b+1,a]*(1-u)*v+im[b+1,a+1]*u*v
def grow(im,m,r=24):
    "carries colours past the edges of the map's pieces"
    from scipy.ndimage import distance_transform_edt as e; d,ix=e(~m,return_indices=True); o=im.copy(); k=(~m)&(d<=r); o[k]=im[ix[0][k],ix[1][k]]; return o
