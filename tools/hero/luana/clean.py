# Portrait 2 with the hair off her cheek and temple (the clear side mirrored across) and the lips together: the starting picture for the skin
import sys,json; sys.path.insert(0,'lib'); import numpy as np; from ras import *; from lmk import lmk; from PIL import Image,ImageFilter; from scipy.spatial import Delaunay,cKDTree; from scipy.ndimage import map_coordinates,gaussian_filter as gf
im=np.asarray(Image.open('pics/r2.png').convert('RGB')).astype(np.float32); H,W=im.shape[:2]; L=lmk(im.astype(np.uint8),'dl/mp/face_landmarker.task')[:468,:2]; V=np.load('w/ict.npz')['V']; idx=np.load('w/corr.npz')['idx'][:468]; P=V[idx]; _,mir=cKDTree(P).query(P*[-1,1,1]); x=P[:,0]
def warp(im,dst,src):
    "each triangle of dst filled from the same triangle of src; outside the face the picture stays"
    ed=np.array([[-50,-50],[W+50,-50],[-50,H+50],[W+50,H+50]]); t=Delaunay(dst).simplices; ii,b,_=raster(np.c_[dst,np.ones(len(dst))].astype(np.float32),np.r_[t,t[:,[0,2,1]]],W,H); m=ii>=0; tt=np.r_[t,t[:,[0,2,1]]]; q=np.einsum('ij,ijk->ik',b[m],src[tt[ii[m]]]); o=im.copy(); o[m]=np.stack([map_coordinates(im[...,c],[q[:,1],q[:,0]],order=1,mode='nearest') for c in range(3)],1); return o,m
up=[13,312,311,310,415,82,81,80,191]; lo=[14,317,402,318,324,87,178,88,95]; D=L.copy(); gap=np.zeros(468)
g=np.linalg.norm(L[13]-L[14]); dv=(L[13]-L[14]); y=P[:,1]; lip=P[idx.searchsorted(-1) if 0 else 14,1]; low=(P[:,1]<=P[14,1]+.02)
f=np.clip(1-(P[14,1]-P[:,1])/5.5,0,1)*np.exp(-(x/3.2)**2); D[low]+=(dv*.94)*f[low,None]
for a,b in zip(up,lo): D[b]=D[a]*.96+L[b]*.04
o,_=warp(im,D,L); o2,m=warp(o,D,D[mir]); sx=np.zeros((H,W),np.float32)
t=Delaunay(D).simplices; tt=np.r_[t,t[:,[0,2,1]]]; ii,b,_=raster(np.c_[D,np.ones(468)].astype(np.float32),tt,W,H); mm=ii>=0; sx[mm]=np.einsum('ij,ij->i',b[mm],x[tt[ii[mm]]]); side=np.sign(np.median(L[x>3][:,0])-np.median(L[x<-3][:,0])); print('her left is image',('left','right')[int(side>0)])
k=np.where(mm,np.clip((-.2-sx)/1.2,0,1),0); er=gf(mm.astype(np.float32),5); k=gf(k.astype(np.float32),3)*np.clip((er-.5)*2,0,1); o=o*(1-k[...,None])+o2*k[...,None]; Image.fromarray(o.clip(0,255).astype(np.uint8)).save('w/init-clean.png'); Image.fromarray(np.concatenate([im,o],1).clip(0,255).astype(np.uint8)).save('shots/clean.jpg',quality=90)
