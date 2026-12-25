# The cloth sheet: plain red crepe, gathers under the waist and bust, wrinkled sash, gold and tan patches. python kitpaintr.py -> w/kit_base.png, w/kit_nrm.png, w/kit_rm.png
import sys; sys.path.insert(0,'lib'); import numpy as np; from ras import *; from noise3 import vn,fbm,ss; from scipy import ndimage as nd; from PIL import Image; from headlib import grow
S=2048; k=np.load('w/kit.npz'); V,F,UV,part=k['V'],k['F'],k['UV'],k['part']; names=[str(x) for x in k['names']]; nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12); cl=np.isin(part,[names.index(q) for q in ('top','skirt','sash')]); Pr=(UV[cl]*S).reshape(-1,2); ix,bc=raster(np.c_[Pr,np.ones(len(Pr))].astype(np.float32),np.arange(len(Pr)).reshape(-1,3),S,S)[:2]; mk=ix>=0; f=F[cl][ix[mk]]; p=np.einsum('ij,ijk->ik',bc[mk],V[f]); pt=part[cl][ix[mk]]; sk=pt==names.index('skirt'); sa=pt==names.index('sash'); tp=pt==names.index('top')
x,y,z=p.T; th=np.arctan2(x,z-np.where(tp,.03,.03)); arc=th*.135
# folds: gathers run down from the sash and fade; under the bust they run up from it; the sash wrinkles along its length
g=np.zeros(len(p)); w1=arc+.004*vn(p,.05,2); gath=lambda n,s: np.abs(np.sin(w1*n+1.3*vn(np.c_[arc*1.0,y*.12,0*y],.05,s)))**.8
dn=np.clip((1.088-y)/.45,0,1); g+=sk*(ss(.45,.0,dn)*(.75*gath(150,3)+.45*gath(260,4))+.30*gath(60,5)*ss(0,.4,dn)); up=np.clip((y-1.13)/.12,0,1); g+=tp*(ss(1,.0,up)*(.55*gath(140,6)+.3*gath(240,7))); g+=tp*.10*fbm(p,.07,9,2); g+=sa*(.9*np.abs(np.sin(y*430+2.2*vn(np.c_[arc,y*.4,0*y],.05,11)+np.sin(arc*18)*1.6))**.8)
hem=sk*np.exp(-((y-.649-.0*x)/.0011)**2)*-.5; e=np.zeros(len(p))
weave=np.sin(y*2*np.pi/.0013)*np.sin(arc*2*np.pi/.0013); cr=.6*vn(p,.0016,21)
H=np.zeros((S,S),np.float32); H[mk]=g*3.4+hem*2+weave*.10+cr*.22; H=grow(H[...,None],mk,10)[...,0]
base=np.array([172,20,34.]); mu=fbm(p,.06,3,3); col=base*(1+.05*mu+.03*cr)[:,None]; dark=np.zeros((S,S),np.float32); q=nd.gaussian_filter(H,7)-nd.gaussian_filter(H,1.); dark[mk]=q[mk]; col=col*(1-.26*np.clip(dark[mk],0,1.6))[:,None]+np.array([26,10,12.])*np.clip(-dark[mk],0,1.2)[:,None]
C=np.full((S,S,3),base); C[mk]=col; C=grow(C,mk,12); Hs=nd.gaussian_filter(H,.8); nt=nz(np.stack([-nd.sobel(Hs,1)/8,nd.sobel(Hs,0)/8,np.ones_like(Hs)],-1)); nt[~nd.binary_dilation(mk,iterations=8)]=[0,0,1]
pp=k['patch'].astype(int); rm=np.zeros((S//2,S//2,3),np.uint8); rm[...]=(255,188,0); yy,xx=np.mgrid[:170,:240]
for (px,py),c,(ro,me),kind in zip(pp,((176,128,84),(150,104,66),(255,214,132),(255,214,132),base,base),((150,0),(175,0),(84,70),(84,70),(188,0),(188,0)),(0,0,0,0,1,2)):
    q=np.ones((170,240,1))*np.array(c,float)
    if kind: h=np.abs(np.sin(xx*.16+.8*np.sin(yy*.05)))**.8*(1 if kind==1 else np.clip(1-yy/120,0.15,1)); q*=(.80+.24*h)[...,None]; hh=h*3; n_=nz(np.stack([-nd.sobel(hh,1)/8,nd.sobel(hh,0)/8,np.ones_like(hh)],-1))
    else: n_=np.tile([0,0,1.],(170,240,1))
    C[py-20:py+150,px-40:px+200]=q; nt[py-20:py+150,px-40:px+200]=n_; rm[(py-20)//2:(py+150)//2,(px-40)//2:(px+200)//2]=(255,ro,me)
Image.fromarray(rm).save('w/kit_rm.png'); Image.fromarray(C.clip(0,255).astype(np.uint8)).save('w/kit_base.png'); Image.fromarray(((nz(nt)*.5+.5)*255).round().astype(np.uint8)).save('w/kit_nrm.png')
