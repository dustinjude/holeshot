# Head and body in one space (metres, y up, facing +z, soles on the floor), in the picture's proportions: python manf.py <head.npz> <out.npz>
import sys; sys.path.insert(0,'lib'); import numpy as np; from ras import *; from PIL import Image; from scipy.spatial import cKDTree
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
b=np.load('body/bs.npz'); J0=np.load('body/joints2.npz'); Wz=np.load('body/weights.npz'); w=Wz['w'].astype(float); w/=w.sum(1,keepdims=True); nm=[str(x) for x in Wz['names']]
Y=lambda p:np.c_[p[:,0],p[:,2],-p[:,1]]; m1,m2=Y(b['m1']),Y(b['m2']); fl=m1[:,1].min(); m1[:,1]-=fl; m2[:,1]-=fl; J={k:Y(J0[k][None])[0]-[0,fl,0] for k in J0.files}
z=np.load('../hero2/w/ict.npz'); eI=z['V'][21451:22221].mean(0); eL=Y(b['eyeL']).mean(0)-[0,fl,0]; S=eI[0]/eL[0]; off=eI*[0,1,1]-eL*[0,1,1]*S; h=(np.load(sys.argv[1])['V']-off)/S
t,j=cKDTree(m1).query(m2,k=4); q=1/(t+1e-5)**2; q/=q.sum(1,keepdims=True); w2=(w[j]*q[...,None]).sum(1); H=1.641
# how much wider each height is made: torso round the spine, legs round their own bones
hy=[0,.05,.108,.17,.235,.299,.36,.434,.49,.516]; kl=[.96,.93,.90,1.0,1.09,1.02,1.06,1.10,1.09,1.08]; ty=[.40,.49,.516,.548,.59,.633,.665,.70,.76,.82,.9]; kt=[1.09,1.095,1.10,1.09,1.02,.955,.955,.985,1.0,1.0,1.0]
def bone(P,s):
    a=[J[s+k] for k in ('UpLeg','Leg','Foot')]; y=P[:,1]; ax=np.stack([np.interp(y,[a[2][1],a[1][1],a[0][1]],[a[2][i],a[1][i],a[0][i]]) for i in (0,2)],1); return ax
def shape(P,W):
    leg={s:W[:,[i for i,n in enumerate(nm) if n.startswith(s) and ('Leg' in n or 'Foot' in n or 'Toe' in n)]].sum(1) for s in('Left','Right')}; arm=W[:,[i for i,n in enumerate(nm) if 'Arm' in n or 'Hand' in n or 'Shoulder' in n]].sum(1); y=P[:,1]/H; O=P.copy(); k=np.interp(y,ty,kt); tr=P.copy(); zc=np.interp(y,[.4,.55,.65,.8],[-.03,-.035,-.02,-.03]); tr[:,0]*=k; tr[:,2]=zc+(P[:,2]-zc)*(1+(k-1)*.75)
    up=ss(.40,.50,y); lg=np.zeros_like(P); s_=leg['Left']+leg['Right']
    for s in ('Left','Right'): ax=bone(P,s); kk=np.interp(y,hy,kl)*(1-0*y); q=P.copy(); q[:,0]=ax[:,0]*np.interp(y,[0,.3,.5],[1,1.02,1.05])+(P[:,0]-ax[:,0])*kk; q[:,2]=ax[:,1]+(P[:,2]-ax[:,1])*(1+(kk-1)*.85); lg+=leg[s][:,None]*q
    foot=ss(.055,.10,y); body=tr*(1-s_)[:,None]+lg; body=np.where((s_>1e-3)[:,None],body*(1-up[:,None])+(tr*(1-s_[:,None]*(1-up[:,None]))+lg*(1-up[:,None]))*up[:,None],tr); body=foot[:,None]*body+(1-foot[:,None])*P; a=np.clip(arm,0,1)[:,None]; return body*(1-a)+P*a
m1s,m2s=shape(m1,w),shape(m2,w2); JN={}
for k in J:
    d,i=cKDTree(m1).query(J[k],k=300); JN[k]=J[k]+(m1s[i]-m1[i]).mean(0)*(0 if 'Hand' in k or 'Arm' in k else 1)
    if not k.startswith(('Left','Right')): JN[k][0]=0
# the head's neck settles onto the body's
Q2=b['q2']; T2,_=tris(Q2); N2=normals(m2s,T2); tr=cKDTree(m2s); sk=np.arange(11248); chin=(-7.9-off[1])/S; y=h[sk,1]; back=ss(.02,-.06,h[sk,2]); lo,hi=chin-.062+.03*back,chin-.012+.045*back; k=ss(hi,lo,y) if 0 else 1-ss(lo,hi,y); d,i=tr.query(h[sk],k=6); q=1/(d+1e-4)**2; q/=q.sum(1,keepdims=True); near=(m2s[i]*q[...,None]).sum(1); nn=(N2[i]*q[...,None]).sum(1); print('neck gap mm before',np.percentile(np.linalg.norm(near-h[sk],axis=1)[k>.9]*1000,[50,95]).round(1)); h[sk]=h[sk]*(1-k[:,None])+(near+nn*.0006)*k[:,None]
from headlib import T as HT_
_e=np.sort(np.r_[HT_[:,[0,1]],HT_[:,[1,2]],HT_[:,[2,0]]],1); _u,_c=np.unique(_e,axis=0,return_counts=True); rim=np.unique(_u[_c==1]); rim=rim[h[rim,1]<chin-.02]; dr,_=cKDTree(h[rim]).query(h[sk]); inn=sk[(dr>.014)]; d2,_=cKDTree(h[inn]).query(m1s); keep=~((d2<.0075)|(m1s[:,1]>chin-.02)&(np.abs(m1s[:,0])<.12)); print('rim',len(rim))
G=1.74/h[sk][:,1].max(); m1s*=G; m2s*=G; h*=G; JN={k:v*G for k,v in JN.items()}; np.savez(sys.argv[2],W=w,W2=w2,names=np.array(nm),body=m1s,m2=m2s,Q1=b['q1'],Q2=Q2,head=h,keep=keep,HS=G/S,**{'J_'+k:v for k,v in JN.items()}); print('scale',round(G,3),'head',np.ptp(h[sk][:,1][y>chin])if 0 else '','kept',keep.sum(),len(keep))
B=m1s[w[:,[i for i,n in enumerate(nm) if 'Arm' in n or 'Hand' in n]].sum(1)<.4]
for n,(hh,a) in dict(underbust=(.679,.166),waist=(.633,.132),hip=(.548,.212),hipmax=(.516,.227),thigh=(.434,.229),knee=(.299,.192),calf=(.235,.221),ankle=(.108,.205)).items(): q=B[np.abs(B[:,1]/1.74-hh)<.004]; print(n,a,round(np.ptp(q[:,0])/1.74,3),end=' | ')
T1,_=tris(b['q1']); T1=T1[keep[T1].any(1)]; from headlib import T as TH; A=np.r_[m1s,h[sk]]; TA=np.r_[T1,TH+len(m1s)]; N=normals(A,TA); o=[]
for yaw in (0,-45,-90,180): P=cam(A,560,1100,5400,10,yaw,0,(0,.87,0)); i,bc,_=raster(P,TA,560,1100); n,m=pick(N,TA,i,bc); r=np.radians(-yaw); l=np.array([.35,.45,.82]); l/=np.linalg.norm(l); L=np.array([l[0]*np.cos(r)+l[2]*np.sin(r),l[1],-l[0]*np.sin(r)+l[2]*np.cos(r)]); s=np.clip(n@L,0,1)*.8+.2; o.append(np.where(m[...,None],s[...,None]*np.array([150,175,215]),90).astype(np.uint8))
Image.fromarray(np.concatenate(o,1)).save('shots/man.jpg',quality=88)
