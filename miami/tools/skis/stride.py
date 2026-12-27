# One stride of each clip as a table of targets for the rider's rig: python table.py out.json
import json, sys, numpy as np
from scipy.spatial.transform import Rotation as Ro
import gait as g
ANKLE=.112
LEG=float(sys.argv[2]) if len(sys.argv)>2 else .845
quat=lambda M:Ro.from_matrix(M).as_quat()
def row(f,x0,k,gr):
    o=[]; H=(f['hip']-[x0,ANKLE,0])*k; o+=list(H)+list(quat(f['hipQ']))+list(quat(f['chestQ']))+list(quat(f['headQ']))
    for s in ('Left','Right'):
        o+=list((f[s+'hand']-f[s+'arm'])/f['armlen'])+list(quat(f[s+'handQ']))      # the wrist as seen from the shoulder, in lengths of the arm
        o+=list((f[s+'foot']-[x0,ANKLE,0])*k)+list(quat(f[s+'footQ']))              # the ankle, 0 where it is while the foot is flat on the ground
        o+=[f[s+'toe']]+list(f[s+'elbow'])+list(f[s+'knee'])
    return np.array(o)
QUATS=[3,7,11]+[a for s in (0,21) for a in (15+3+s,15+7+3+s)]
def fix(R,ref):                                 # the same turn can be written two ways: take the one nearest to the row before
    for a in QUATS:
        if R[a:a+4]@ref[a:a+4]<0: R[a:a+4]*=-1
    return R
def norm(R):
    for a in QUATS: R[a:a+4]/=np.linalg.norm(R[a:a+4])
    return R
def stride(a,period,start,n,speed):
    tr=g.clip(a); T=max(v[0][-1] for v in tr.values()); fr=[g.frame(tr,min(T,start+period*i/n)) for i in range(n+n//4+1)]
    k=LEG/fr[0]['leg']; x0=np.mean([f['hip'][0] for f in fr]); gr=min(min(f['Leftfoot'][1],f['Rightfoot'][1]) for f in fr)
    R=[]
    for f in fr:
        r=row(f,x0,k,0); R.append(fix(r,R[-1]) if R else r)
    R=np.array(R)
    if len(R)>n and start+period*1.2<T:         # the first quarter of the next stride fades into the first quarter of this one, so that it closes
        m=n//4
        for i in range(m+1):
            w=i/m; R[i]=norm(fix(R[n+i].copy(),R[i])*(1-w)+R[i]*w)
    return dict(period=period,speed=speed*k,rows=[[round(float(x),4) for x in r] for r in R[:n]]),k,gr
A={a['name']:a for a in g.m['animations']}
w,k,gr=stride(A['Casual_Walk'],1.3889,.9,24,.75); r,_,g2=stride(A['Run_02'],.6667,0,16,4.35)
print('scale',k,'ground',gr,g2,len(w['rows'][0]),'floats a row'); json.dump(dict(walk=w,run=r),open(sys.argv[1],'w'),separators=(',',':'))
