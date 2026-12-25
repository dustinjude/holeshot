import sys; sys.path.insert(0,'lib'); from ras import *; from scipy.spatial import cKDTree
z=dict(np.load('hbmict.npz')) if 0 else dict(np.load('../hero2/w/ict.npz')); V0=z['V']; V=np.load('w/fem.npz')['V']; d,m=cKDTree(V0).query(V0*[-1,1,1]); ok=d<.02; print('has a twin',ok.mean().round(3),'worst',d.max().round(3))
A=V.copy(); B=V[m]*[-1,1,1]; T,_=tris(z['F']); sk=T[(T<11248).all(1)]
# rough spots: how far a point sits from its neighbours' middle compared with the plain head; keep the smoother side
import scipy.sparse as sp
n=len(V); e=np.r_[sk[:,[0,1]],sk[:,[1,2]],sk[:,[2,0]]]; M=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); dg=np.maximum(np.asarray(M.sum(1)).ravel(),1); M=sp.diags(1/dg)@M
lap=lambda X:X-M@X; D=V-V0; r=np.linalg.norm(lap(D),axis=1); r=M@(M@(M@r)); w=1/(r**2+1e-7); wa,wb=w,w[m]; S=(A*wa[:,None]+B*wb[:,None])/(wa+wb)[:,None]; S=np.where(ok[:,None],S,V); d=S-V0
hot=np.linalg.norm(lap(d),axis=1); k=np.clip((hot-.012)/.03,0,1); k=np.clip(M@(M@k)*2,0,1)[:,None]; k[11248:]=0
for _ in range(12): d=d*(1-k)+(M@d)*k
ax=np.abs(V0[:,0]); from numpy import clip
nose=clip(1-np.hypot((ax-1.55)/1.25,(V0[:,1]+.35)/1.5),0,1)*2*(V0[:,2]>8.6); mouth=clip(1.3-np.hypot(ax/3.0,(V0[:,1]+3.55)/1.35),0,1)*1.6*(V0[:,2]>8)
q=clip(np.maximum(nose,mouth),0,1)[:,None]; q[11248:]=0
for _ in range(90): d=d*(1-q)+(M@d)*q
z['V']=V0+d; 
# eyeballs, lashes and mouth parts ride with the skin round them; only the skin was matched to the sculpt
np.savez('w/ict_f.npz',**{q:z[q] for q in z}); print('eye centres',z['V'][21451:22221].mean(0).round(2),V0[21451:22221].mean(0).round(2),'eye size',np.ptp(z['V'][21451:22221],0).round(2),np.ptp(V0[21451:22221],0).round(2))
