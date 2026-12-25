# His skeleton for posing: bones as matrices, skin to a pose and back again. Metres, y up, facing +z. His left is +x.
import numpy as np
from scipy.spatial.transform import Rotation as R
q_=np.load('w/man.npz'); names=[str(x) for x in q_['names']]; J=dict(np.load('w/jo.npz').items())
PAR=dict(Spine='Hips',Spine1='Spine',Spine2='Spine1',Neck='Spine2',Head='Neck',HeadTop_End='Head')
for s in ('Left','Right'):
    PAR.update({s+'Shoulder':'Spine2',s+'Arm':s+'Shoulder',s+'ForeArm':s+'Arm',s+'Hand':s+'ForeArm',s+'UpLeg':'Hips',s+'Leg':s+'UpLeg',s+'Foot':s+'Leg',s+'ToeBase':s+'Foot',s+'Toe_End':s+'ToeBase'})
    for f in ('Thumb','Index','Middle','Ring','Pinky'):
        PAR[s+'Hand%s1'%f]=s+'Hand'
        for i in (1,2,3): PAR[s+'Hand%s%d'%(f,i+1)]=s+'Hand%s%d'%(f,i)
ORD=['Hips']; [ORD.append(c) for p in ORD for c in PAR if PAR[c]==p]
def rot(ax,deg): return R.from_rotvec(np.radians(deg)*np.asarray(ax,float)/np.linalg.norm(ax)).as_matrix()
def pose(rots,move=(0,0,0)):
    "rots: bone -> 3x3 turn in the body's own axes, applied on top of what its parent does; gives bone -> (turn, shift)"
    M={}
    for b in ORD:
        r=rots.get(b,np.eye(3)); j=J[b]
        if b=='Hips': G=r; t=j+np.asarray(move)-G@j
        else: Rp,tp=M[PAR[b]]; G=Rp@r; t=Rp@j+tp-G@j
        M[b]=(G,t)
    return M
def mats(W,M): 
    A=np.stack([M[k][0] for k in names]); t=np.stack([M[k][1] for k in names]); return np.einsum('vb,bij->vij',W,A),W@t
def skin(P,W,M): A,t=mats(W,M); return np.einsum('vij,vj->vi',A,P)+t
def unskin(P,W,M): A,t=mats(W,M); return np.einsum('vij,vj->vi',np.linalg.inv(A),P-t)
def joint(b,M): 
    p=PAR.get(b,b); Rp,tp=M[p]; return Rp@J[b]+tp
def aim(a,b): 
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); s=np.linalg.norm(v); return np.eye(3) if s<1e-8 else rot(v,np.degrees(np.arctan2(s,a@b)))
def stand(k=1.):
    "at ease: weight on his right leg, arms hanging, hands loose. k runs from the modelling pose (0) to this (1)"
    r={}; z=np.array([0,0,1.]); x=np.array([1.,0,0]); y=np.array([0,1.,0])
    r['Hips']=rot(z,-1.6*k)@rot(y,2*k); r['Spine']=rot(z,1.5*k)@rot(x,-.5*k); r['Spine1']=rot(z,.9*k)@rot(x,-1.0*k); r['Spine2']=rot(z,.4*k)@rot(y,-2.*k); r['Neck']=rot(x,1.5*k); r['Head']=rot(y,2*k)@rot(x,-1*k)
    for s,g in (('Left',1),('Right',-1)):
        a=J[s+'ForeArm']-J[s+'Arm']; a/=np.linalg.norm(a); want=np.array([g*.19,-1,-.02]); q=aim(a,want); ang=np.linalg.norm(R.from_matrix(q).as_rotvec()); r[s+'Shoulder']=rot(z,-g*2.5*k); q=R.from_rotvec(R.from_matrix(r[s+'Shoulder'].T@q).as_rotvec()*k).as_matrix(); r[s+'Arm']=q
        f=J[s+'Hand']-J[s+'ForeArm']; f/=np.linalg.norm(f); f1=(r[s+'Shoulder']@q)@f; w2=np.array([g*.06,-1,.23]); G=aim(f1,w2); r[s+'ForeArm']=R.from_rotvec(R.from_matrix((r[s+'Shoulder']@q).T@G@(r[s+'Shoulder']@q)).as_rotvec()*k).as_matrix()
        for fi,c in (('Index',14),('Middle',18),('Ring',22),('Pinky',25)):
            for i,m in ((1,.9),(2,1.25),(3,.8)):
                b=s+'Hand%s%d'%(fi,i); d=J[s+'Hand%s%d'%(fi,i+1)]-J[b]; ac=J[s+'HandIndex1']-J[s+'HandPinky1']; ax=np.cross(d,np.cross(ac,d)); r[b]=rot(ac if g<0 else -ac,(c*m)*k)
    th=np.array([1,0,0]); 
    for s,g,out,fw,kn in (('Right',-1,-4.6,0.,1.),('Left',1,-3.2,-3.5,7.)):
        r[s+'UpLeg']=rot(z,g*out*k)@rot(x,fw*k); r[s+'Leg']=rot(x,kn*k)
    r['LeftUpLeg']=rot(y,6*k)@r['LeftUpLeg']
    M=pose(r)
    for s in ('Left','Right'): # feet flat on the floor again
        G=M[s+'Foot'][0]; e=R.from_matrix(G).as_euler('YXZ'); flat=R.from_euler('YXZ',[e[0],0,0]).as_matrix(); r[s+'Foot']=M[PAR[s+'Foot']][0].T@flat
    M=pose(r); lo=min(joint('RightToe_End',M)[1]-J['RightToe_End'][1],9); return pose(r,(0,-lo,0)),r
