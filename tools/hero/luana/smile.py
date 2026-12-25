# Evens the two halves, narrows the jaw a little, gives her an open smile, and cuts out the teeth, gums and mouth that show. python smile.py <head2.npz> <fit.npz> <out.npz> -> also w/teeth.npz
import sys; sys.path.insert(0,'lib'); from headlib import *; from scipy.spatial import cKDTree; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
import os; K=float(os.environ.get('SMILE','1')); q=dict(np.load(sys.argv[1])); V=q['V'].copy(); f=np.load(sys.argv[2]); z=np.load('w/ict.npz'); V0=z['V']; n=11248; d,mir=cKDTree(V0[:n]).query(V0[:n]*[-1,1,1]); print('mirror miss mm',(d.max()*10).round(3))
h=V[:n]; cx=np.median((h[:,0]+h[mir,0])/2); M=h[mir]*[-1,1,1]+[2*cx,0,0]; h=.35*h+.65*M; h[:,0]-=cx; ax=np.abs(h[:,0]); fr=ss(-2,3,h[:,2])*ss(-15,-9.5,h[:,1]); k=ss(3.5,-7.5,h[:,1])*fr; h[:,0]*=1-.115*k; k2=ss(3.4,6.5,ax)*ss(4,-1,h[:,1])*ss(-9,-4,h[:,1])*fr; h[:,0]*=1-.05*k2
ex=list(z['ex']); W={'mouthSmile':.74,'cheekSquint':.40,'mouthUpperUp':.22,'jawOpen':.105,'mouthLowerDown':.20,'mouthDimple':.12,'eyeSquint':.10,'mouthStretch':.12,'browOuterUp':.22,'browDown':.16}; E=np.zeros_like(V0)
for name,w in W.items():
    for i,x in enumerate(ex):
        if x.split('_')[0]==name: E+=z['EX'][i]*w*K
k3=ss(-5.5,-9.,h[:,1])*fr*ss(1,4,h[:,2]); h[:,0]*=1-.06*k3; S=h+E[:n]; q['V']=np.r_[S,V[n:]]; np.savez(sys.argv[3],**q)
# teeth: the library's own, in this head's proportions, set behind the lips where they sat before the smile
p=f['p']; nI=int(f['nI']); full=V0+np.tensordot(p[7:7+nI],z['ID'],1); lipv=np.where((np.abs(V0[:9409,0])<2.4)&(np.abs(V0[:9409,1]+3.4)<1.3)&(V0[:9409,2]>9))[0]; off=np.median(h[lipv]-full[lipv],axis=0); off[0]=0; P=full+off+E; mats=list(z['mats']); print('teeth shift',off.round(2))
def part(name): t,_=tris(FQ[z['M']==mats.index(name)]); return t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
tt,gt=part('M_Teeth'),part('M_GumsTongue'); X=P.copy(); X[:n]=S; X[14062:21451]=X[14062:21451]*[.97,1,1]; 
e=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]; ks=np.sort(e,1); _,i,c=np.unique(ks,axis=0,return_index=True,return_counts=True); B=e[i[c==1]]; near=lambda v:(np.abs(V0[v,0])<3.4)&(np.abs(V0[v,1]+3.4)<2.2)&(V0[v,2]>5); B=B[near(B[:,0])&near(B[:,1])]; nx={a:b for a,b in B}; loops=[]; left=set(nx)
while left:
    a=min(left); L=[]; 
    while a in left: left.discard(a); L.append(a); a=nx.get(a,-1)
    loops.append(L)
L=max(loops,key=len); print('mouth opening',len(L),'points, z',S[L][:,2].min().round(1),S[L][:,2].max().round(1),[len(x) for x in loops])
# keep only what a viewer can see past the lips, from in front, the sides, above and below
A=np.concatenate([T,tt,gt]); seen=np.zeros(len(A),bool); org=np.zeros(3); 
for yaw in (0,-25,25,-50,50):
    for pit in (-14,0,14): PP=cam(X,900,900,5200,110,yaw,pit,(0,-3.5,8)); ii,_,_=raster(PP,A,900,900); seen[np.unique(ii[ii>=0])]=True
st=seen[len(T):len(T)+len(tt)]; sg=seen[len(T)+len(tt):]; F=np.r_[tt[st],gt[sg]]; vt=np.unique(F); print('teeth triangles',st.sum(),'gums',sg.sum())
re=-np.ones(len(X),int); re[vt]=np.arange(len(vt)); N=np.nan_to_num(normals(X,np.r_[tt,gt])); TP=X[vt]; TN=N[vt]; teeth=vt>=17039; front=TP[:,2].max(); dep=ss(front-3.6,front-.4,TP[:,2]); uvT=np.where(teeth[:,None],[.03,.03],[.97,.03]); shade=np.where(teeth,.42+.40*dep,.40+.55*dep)
# dark inside: the opening carried back and closed
R=S[L]; c0=R.mean(0); r1=c0+(R-c0)*[1.02,1.25,1]+[0,0,-.9]; r2=c0+(R-c0)*[.9,1.3,1]+[0,0,-3.4]; m=len(L); i=np.arange(m); j=np.roll(i,-1); BP=np.r_[R,r1,r2,[r2.mean(0)]]; BI=np.r_[np.c_[i,m+i,m+j],np.c_[i,m+j,j],np.c_[m+i,2*m+i,2*m+j],np.c_[m+i,2*m+j,m+j],np.c_[2*m+i,np.full(m,3*m),2*m+j]]; bs=np.r_[np.full(m,.85),np.full(m,.45),np.full(m+1,.25)]
np.savez('w/teeth.npz',P=np.r_[TP,BP],N=np.r_[TN,np.tile([0,0,1.],(len(BP),1))],UV=np.r_[uvT,np.tile([.97,.97],(len(BP),1))],S=np.r_[shade,bs],I=np.r_[re[F],BI+len(vt)])
# a quick look
CT=np.r_[np.tile([205,150,120.],(len(T),1)),np.tile([236,228,214.],(st.sum(),1)),np.tile([190,95,92.],(sg.sum(),1)),np.tile([60,18,18.],(len(BI),1))]; Q=np.r_[S,TP,BP]; AF=np.r_[T,re[F]+n,BI+n+len(vt)]; NQ=np.nan_to_num(normals(Q,AF)); o=[]
for yaw in (0,-35,-80): PP=cam(Q,620,760,2300,110,yaw,0,(0,-.5,2)); ii,bb,_=raster(PP,AF,620,760); mm=ii>=0; nn,_=pick(NQ,AF,ii,bb); r=np.radians(-yaw); l=np.array([.3,.4,.86]); l=np.array([l[0]*np.cos(r)+l[2]*np.sin(r),l[1],-l[0]*np.sin(r)+l[2]*np.cos(r)]); o.append(np.where(mm[...,None],CT[ii]*(.45+.6*np.clip(np.abs(nn@l),0,1))[...,None],110).clip(0,255).astype(np.uint8))
Image.fromarray(np.concatenate(o,1)).save('shots/smile.jpg',quality=90)
