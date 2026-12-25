# The cloth sheet: solid sky-blue weave with raised flowers, plain front panel. python kitpaint.py -> w/kit_base.png, w/kit_nrm.png
import sys; sys.path.insert(0,'lib'); import numpy as np; from ras import *; from noise3 import vn,fbm,ss; from scipy import ndimage as nd; from scipy.spatial import cKDTree; from PIL import Image; from headlib import grow
S=2048; k=np.load('w/kit.npz'); V,F,UV,part=k['V'],k['F'],k['UV'],k['part']; names=[str(x) for x in k['names']]; N=normals(V,F); nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12); cl=np.isin(part,[names.index('top'),names.index('shorts')]); C=np.full((S,S,3),np.array([150,176,212.])); Hh=np.zeros((S,S),np.float32)
Pr=(UV[cl]*S).reshape(-1,2); ix,bc=raster(np.c_[Pr,np.ones(len(Pr))].astype(np.float32),np.arange(len(Pr)).reshape(-1,3),S,S)[:2]; mk=ix>=0; f=F[cl][ix[mk]]; b=bc[mk]; p=np.einsum('ij,ijk->ik',b,V[f]); n=nz(np.einsum('ij,ijk->ik',b,N[f])); sh=part[cl][ix[mk]]==names.index('shorts')
p2=p.copy(); p2[sh,0]=np.abs(p2[sh,0])   # both legs share the drawing
rng=np.random.default_rng(12); ax=np.abs(p[:,0]); y=p[:,1]; panel=(~sh)&(p[:,2]>-.02)&(ax<np.interp(y,[1.225,1.40,1.47],[.0,.064,.085])-.004+.004*vn(p,.02,5)); strap=(~sh)&(y>1.40)
def flowers(r0,r1,sp,seed,ban):
    "scattered flower heads: height and which part of a flower each point is on"
    rg=np.random.default_rng(seed); q=rg.permutation(len(p2))[:60000]; q=q[~ban[q]]; keep=[]; g={}
    for i in q:
        c=tuple((p2[i]/sp).astype(int)); 
        if all(((p2[j]-p2[i])**2).sum()>sp*sp for a in (-1,0,1) for b_ in (-1,0,1) for d in (-1,0,1) for j in g.get((c[0]+a,c[1]+b_,c[2]+d),())): keep.append(i); g.setdefault(c,[]).append(i)
    c=p2[keep]; cn=n[keep].copy(); cn[sh[keep],0]*=np.sign(p[keep][sh[keep],0]); R=rg.uniform(r0,r1,len(c)); ph=rg.uniform(0,6.28,len(c)); np_=rg.choice([5,5,6,8],len(c)); d,i=cKDTree(c).query(p2,k=3); h=np.zeros(len(p2)); hub=h.copy(); edge=h.copy()
    for j in range(3):
        q_=i[:,j]; v=p2-c[q_]; nn=nz(cn[q_]); t1=nz(np.cross(nn,[0.,1,.01])); t2=np.cross(nn,t1); u=(v*t1).sum(1); w=(v*t2).sum(1); r=np.hypot(u,w)/R[q_]; th=np.arctan2(w,u)+ph[q_]; pt=np.abs(np.cos(th*np_[q_]/2)); rim=.50+.50*pt**.55; x=r/rim; a=ss(1.0,.86,x); body=a*(.55+.45*np.sqrt(np.clip(x,0,1)))*(.72+.28*pt**.8); vein=.10*np.cos(th*np_[q_]*3)*ss(.25,.6,x)*a; hb=ss(.26,.16,r); hh=np.maximum(body*(1-hb*.35)+vein,hb*(.85+.25*np.cos(r*60))); up=hh>h; h=np.where(up,hh,h); hub=np.where(up,hb,hub); edge=np.where(up,a*ss(.70,.95,x),edge)
    return h,hub,edge,len(c)
ban=panel|(y>1.43)&~sh; h1,b1,e1,n1=flowers(.0125,.0165,.0235,1,ban); h2,b2,e2,n2=flowers(.0060,.0085,.0135,2,ban|(h1>.05)); print('flowers',n1,n2)
off=ss(.0,.006,np.where(panel,0,1.)); h1*=~panel; h2=h2*(~panel)*(h1<.02); h=np.maximum(h1,h2*.7); hub=np.where(h1>.02,b1,b2*(h2>0)); edge=np.where(h1>.02,e1,e2)
# stems between the flowers, the weave, a ribbed band at the waist and a corded edge
st=ss(.085,.03,np.abs(vn(p2,.017,31)))*(h<.02)*(~panel)*.34; wv=np.sin(y*2*np.pi/.0016)*np.sin((np.arctan2(p[:,0],p[:,2])*.13)*2*np.pi/.0016); bandd=sh&(y>1.052); rib=bandd*(.5+.5*np.cos((y-1.063)*2*np.pi/.0072)); 
if bandd.any(): h=np.where(bandd,0,h); st=np.where(bandd,0,st)
lowhem=np.where(sh,y-.738,y-1.108); cord=ss(.0055,.0035,np.abs(lowhem-.0035))*.6+ss(.0045,.002,np.abs(lowhem-.011-.0022*np.cos(np.arctan2(p2[:,0]-.09*sh,p2[:,2])*(.12/.0105)*2*np.pi/1)))*.0
tot=np.maximum(h,st)+.35*rib+cord*(h<.6)*.5; base=np.array([101,143,197.]); pan=np.array([92,137,192.]); pet=np.array([140,175,220.]); mu=fbm(p2,.05,3,3)
col=np.where(panel[:,None],pan,base)*(1+.03*mu)[:,None]*(1+.035*wv*(h<.05))[:,None]; a=ss(.03,.25,h)[:,None]; col=col*(1-a)+(pet*(.86+.20*h)[:,None]*(1+.03*mu)[:,None])*a; col=col*(1-edge[:,None]*.0)+edge[:,None]*a*np.array([14,12,8.]); col=col*(1-hub[:,None]*.18*(h>.05)[:,None]); sa=ss(.05,.3,st)[:,None]; col=col*(1-sa*.7)+np.array([140,176,222.])*sa*.7; ca=(cord*(h<.6))[:,None]; col=col*(1-ca*.6)+np.array([150,184,226.])*ca*.6; col=np.where(bandd[:,None],np.array([112,153,205.])*(.86+.18*rib)[:,None],col)
Hh[mk]=tot; dark=nd.gaussian_filter(Hh,5)-Hh; C[mk]=col; C*=(1-.42*np.clip(dark,0,.6))[...,None]; H2=nd.gaussian_filter(Hh,.9)*6.0; wy=np.zeros((S,S),np.float32); wy[mk]=wv*.12*(tot<.05); H2+=wy
gx=np.where(mk,nd.sobel(H2,1)/8,0); gy=np.where(mk,nd.sobel(H2,0)/8,0); er=nd.binary_erosion(mk,iterations=2); gx*=er; gy*=er; nt=nz(np.stack([-gx*.8,gy*.8,np.ones_like(gx)],-1))
# plain patches: straps and sole in a deeper blue, gold, green glass
pp=k['patch'].astype(int); C=grow(C,mk,12); nt=grow(nt,mk,12)
for (px,py),c in zip(pp,((78,122,186),(92,132,188),(214,170,92),(38,92,48))):
    C[py-10:py+150,px-40:px+200]=c; nt[py-10:py+150,px-40:px+200]=[0,0,1]
gx_,gy_=pp[3]; yy=np.linspace(0,1,160)[:,None,None]; C[gy_-10:gy_+150,gx_-40:gx_+200]=np.array([30,74,40.])*(1-yy)+np.array([112,150,62.])*yy
rm=np.zeros((S//2,S//2,3),np.uint8); rm[...]=(255,205,0)
for (px,py),(ro,me) in zip(pp,((150,0),(170,0),(70,235),(38,20))): rm[(py-10)//2:(py+150)//2,(px-40)//2:(px+200)//2]=(255,ro,me)
Image.fromarray(rm).save('w/kit_rm.png'); Image.fromarray(C.clip(0,255).astype(np.uint8)).save('w/kit_base.png'); Image.fromarray(((nz(nt)*.5+.5)*255).round().astype(np.uint8)).save('w/kit_nrm.png'); a=Image.open('w/kit_base.png').resize((1000,1000)); o=Image.new('RGB',(2000,1000)); o.paste(a,(0,0)); o.paste(Image.open('w/kit_base.png').crop((500,250,1000,750)).resize((1000,1000)),(1000,0)); o.save('shots/kit.jpg',quality=88)
