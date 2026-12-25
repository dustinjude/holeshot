# Head, eyes, hair, body and clothes together for the viewer: python look.py <head.npz> <man.npz> <folder>
import sys; sys.path.insert(0,'lib'); from headlib import *; import g; from ras import *
from tilt import tilt; V=tilt(np.load(sys.argv[1])['V'][:11248]); m=np.load(sys.argv[2]); H=m['head'][:11248]; k=np.arange(9409); A,_,_,_=np.linalg.lstsq(np.c_[V[k],np.ones(len(k))],H[k],rcond=None); tf=lambda P:np.c_[P,np.ones(len(P))]@A; print('fit mm',np.abs(tf(V[k])-H[k]).max()*1000)
N=np.nan_to_num(normals(H,T)); key=T.ravel().astype(np.int64)*200000+TT.ravel(); u,f,inv=np.unique(key,return_index=True,return_inverse=True); vi=T.ravel()[f]; ti=TT.ravel()[f]; pr=[dict(name='skin',P=H[vi],N=N[vi],UV=np.c_[HUV[ti,0],1-HUV[ti,1]],I=inv.reshape(-1,3),tex='w/atlas.png',rough=.6)]
e=np.load('w/eyes.npz'); pr.append(dict(name='eyes',P=tf(tilt(e['P'])),N=e['N'],UV=e['UV'],C=(e['AO'][:,None]*np.ones(3))**1.6,I=e['I'],tex='w/eye.png',rough=.14)); pr.append(dict(name='lash',P=tf(tilt(e['LP'])),N=e['LN'],UV=e['LUV'],I=e['LI'],tex='w/hairtex.png',cut=.34,double=True,rough=.8))
c_=np.load('w/corr.npz')['idx']; lp=[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]; L_=tilt(np.load(sys.argv[1])['V'])[c_[lp]].copy(); c0=L_.mean(0); L_=c0+(L_-c0)*[1.05,1,1]; L_[:,2]-=.35; L_[1:10,1]+=.35; L_[11:,1]-=.35; L_=np.r_[L_,[L_.mean(0)]]; mf=np.array([[20,(q_+1)%20,q_] for q_ in range(20)]); pr.append(dict(name='mouth',P=tf(L_),N=np.tile([0,0,1.],(21,1)),I=mf,color=(.035,.010,.008),double=True,rough=.8))
bT,_=tris(m['Q1']); bN=normals(m['body'],bT); q=np.load('w/bodyskin.npz'); vi=q['F'].ravel(); pr.append(dict(name='body',P=m['body'][vi],N=bN[vi],UV=q['UV'].reshape(-1,2),I=np.arange(len(vi)).reshape(-1,3),tex='w/body_base.png',nrm='w/body_nrm.png',rough=.6))
q=np.load('w/kit.npz'); vi=q['F'].ravel(); KN=normals(q['V'],q['F']); uv=q['UV'].reshape(-1,2); pr.append(dict(name='kit',P=q['V'][vi],N=KN[vi],UV=uv,I=np.arange(len(vi)).reshape(-1,3),tex='w/kit_base.png',nrm='w/kit_nrm.png',orm='w/kit_rm.png',double=True))
h=np.load('w/hair.npz'); pr.append(dict(name='hair',P=h['P'],N=h['N'],UV=h['UV'],C=np.clip(h['AO'],0,1)[:,None]*np.ones(3),I=h['I'],tex='w/hairtex.png',cut=.32,double=True,rough=.6)); g.write(sys.argv[3],pr)
# bones for every point, and all of it saved for the exporter
from scipy.spatial import cKDTree
nm=[str(x) for x in m['names']]; W1=m['W'].astype(float); W2=m['W2'].astype(float); B2=m['m2']; hd=np.zeros(len(nm)); hd[nm.index('Head')]=1; sp2=np.zeros(len(nm)); sp2[nm.index('Spine2')]=1; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); chin=tf(np.array([[0,-7.9,9.]]))[0,1]
def neckw(P):
    d,i=cKDTree(B2).query(P,k=6); w=1/(d+1e-3)**2; w/=w.sum(1,keepdims=True); w=(W2[i]*w[...,None]).sum(1); fz=ss(.0,.05,P[:,2]); k=np.maximum(ss(chin-.012,chin+.014,P[:,1])*fz,ss(chin+.035,chin+.085,P[:,1]))[:,None]; return w*(1-k)+hd*k
o=dict(names=np.array(nm)); [o.update({k:m[k]}) for k in m.files if k.startswith('J_')]
kq=np.load('w/kit.npz'); bq=np.load('w/bodyskin.npz')
for p in pr:
    n=p['name']; P=p['P']; 
    if n in('skin',): w=neckw(P)
    elif n in('eyes','lash','mouth'): w=np.tile(hd,(len(P),1))
    elif n=='body': w=W1[bq['F'].ravel()]
    elif n=='kit': w=kq['W'][kq['F'].ravel()]
    else: k=(.85*ss(chin-.03,chin-.17,P[:,1]))[:,None]; w=hd*(1-k)+sp2*k
    uv=p['UV'] if 'UV' in p else np.full((len(P),2),.5); mat={'lash':'hair','mouth':'eyes'}.get(n,n); q=dict(P=P,N=p['N'],UV=uv,C=p.get('C',np.ones((len(P),3))),I=p['I'],W=w); q['C']=np.broadcast_to(q['C'],(len(P),3)) if n!='mouth' else np.full((len(P),3),.8); o.update({n+'|'+mat+'|'+a:b for a,b in q.items()})
np.savez('w/prims.npz',**o); print([(p['name'],len(p['I'])) for p in pr])
