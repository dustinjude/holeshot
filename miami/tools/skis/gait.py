# Reads the clips of a figure and writes, for a number of moments of one stride, where hips, chest, head, hands and feet are, in the rider's axes (x ahead, y up, z right),
# in metres for legs as long as the rider's: python3 gait.py out.json
import json, sys, numpy as np
from scipy.spatial.transform import Rotation as Ro, Slerp
D='/home/user/holeshot/models/people/hero-miami/'; m=json.load(open(D+'model.json')); B=open(D+'model.bin','rb').read()
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
    a=m['accessors'][i]; v=m['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; n=NC[a['type']]; st=v.get('byteStride',0) or np.dtype(t).itemsize*n; o=v.get('byteOffset',0)+a.get('byteOffset',0)
    r=np.stack([np.frombuffer(B,t,n,o+k*st) for k in range(a['count'])]).astype(float)
    if a.get('normalized'): r/= {np.int8:127,np.uint8:255,np.int16:32767,np.uint16:65535}[t]
    return r
N=m['nodes']; par={c:i for i,n in enumerate(N) for c in n.get('children',[])}; name={n.get('name','').replace('mixamorig:',''):i for i,n in enumerate(N)}
sk=m['skins'][0]; ib=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); jt=sk['joints']; IB={j:ib[k] for k,j in enumerate(jt)}
def trs(t,r,s):
    M=np.eye(4); M[:3,:3]=Ro.from_quat(r).as_matrix()*np.array(s)[None,:]; M[:3,3]=t; return M
def clip(a):
    tr={}
    for c in a['channels']:
        s=a['samplers'][c['sampler']]; tr[(c['target']['node'],c['target']['path'])]=(acc(s['input'])[:,0],acc(s['output']))
    return tr
def fk(tr,t):
    G={}
    def g(i):
        if i in G: return G[i]
        n=N[i]; v={'translation':n.get('translation',[0,0,0]),'rotation':n.get('rotation',[0,0,0,1]),'scale':n.get('scale',[1,1,1])}
        for k in v:
            if (i,k) in tr:
                T,O=tr[(i,k)]; j=np.clip(np.searchsorted(T,t)-1,0,len(T)-2); f=np.clip((t-T[j])/(T[j+1]-T[j]),0,1); a,b=O[j],O[j+1]
                if k=='rotation' and a@b<0: b=-b
                w=a*(1-f)+b*f; v[k]=w/np.linalg.norm(w) if k=='rotation' else w
        L=trs(v['translation'],v['rotation'],v['scale']); G[i]=(g(par[i])@L) if i in par else L; return G[i]
    for i in range(len(N)): g(i)
    return G
bind={j:np.linalg.inv(IB[j]) for j in jt}; P=lambda n:bind[name[n]][:3,3]
ax=lambda v:(lambda k:np.sign(v[k])*np.eye(3)[k])(np.argmax(abs(v)))
up=ax(P('Head')-P('Hips')); left=ax(P('LeftArm')-P('RightArm')); fwd=np.cross(left,up)
M=np.stack([fwd,up,-left]); S=np.array([[0,0,1],[0,1,0],[-1,0,0.]])           # bind axes and the scene's axes, to ours
rot=lambda A:(lambda u,s,v:u@np.diag([1,1,np.linalg.det(u@v)])@v)(*np.linalg.svd(A[:3,:3]))
turned=lambda G,n:S@rot(G[name[n]]@IB[name[n]])@M.T
mine=json.load(open('/tmp/joints.json')) if False else None
def frame(tr,t):
    G=fk(tr,t); at=lambda n:S@G[name[n]][:3,3]; o={}
    o['hip']=(at('LeftUpLeg')+at('RightUpLeg'))/2; o['hipQ']=turned(G,'Hips'); o['chestQ']=turned(G,'Spine2'); o['headQ']=turned(G,'Head')
    for s in ('Left','Right'):
        o[s+'hand']=at(s+'Hand'); o[s+'handQ']=turned(G,s+'Hand'); o[s+'foot']=at(s+'Foot'); o[s+'footQ']=turned(G,s+'Foot'); q=turned(G,s+'Foot').T@turned(G,s+'ToeBase'); o[s+'toe']=Ro.from_matrix(q).as_rotvec()[2]
        for a,b,c,k in ((s+'Arm',s+'ForeArm',s+'Hand','elbow'),(s+'UpLeg',s+'Leg',s+'Foot','knee')):
            A,Bb,C=at(a),at(b),at(c); n=(C-A)/np.linalg.norm(C-A); d=(Bb-A)-n*((Bb-A)@n); o[s+k]=d/np.linalg.norm(d)
    o['armlen']=np.linalg.norm(at('LeftArm')-at('LeftForeArm'))+np.linalg.norm(at('LeftForeArm')-at('LeftHand')); o['Leftarm']=at('LeftArm'); o['Rightarm']=at('RightArm'); o['leg']=np.linalg.norm(at('LeftUpLeg')-at('LeftLeg'))+np.linalg.norm(at('LeftLeg')-at('LeftFoot')); o['toeat']=[at('LeftToeBase'),at('RightToeBase')]; return o
if __name__=='__main__':
    for a in m['animations']:
        tr=clip(a); T=max(v[0][-1] for v in tr.values()); ts=np.arange(0,T,1/60); F=[frame(tr,t) for t in ts]
        L=np.array([f['Leftfoot']-f['hip'] for f in F]); R=np.array([f['Rightfoot']-f['hip'] for f in F]); H=np.array([f['hip'] for f in F])
        x=L[:,0]-R[:,0]; x=x-x.mean(); ac=np.correlate(x,x,'full')[len(x)-1:]/np.arange(len(x),0,-1); k0=20; pk=[k for k in range(k0,len(ac)-10) if ac[k]>ac[k-1] and ac[k]>=ac[k+1] and ac[k]>.5*ac[0]]
        print(a['name'],'secs %.2f'%T,'leg %.3f'%F[0]['leg'],'hips from',H[0].round(3),'to',H[-1].round(3),'low foot',min(L[:,1].min(),R[:,1].min()).round(3),'period',[round(k/60,3) for k in pk[:4]])
        # how fast the ground goes by under a planted foot
        for nm,Q in (('L',L),('R',R)):
            y=(Q+H)[:,1]; v=np.gradient(Q[:,0])*60; low=y<np.percentile(y,30); print('  ',nm,'planted speed %.2f'%(-np.median(v[low])),'height %.3f'%np.percentile(y,5))
