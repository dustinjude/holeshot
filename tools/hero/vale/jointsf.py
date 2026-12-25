import numpy as np; from PIL import Image,ImageDraw
b=np.load('body/bs.npz'); mb=np.load('../hero/w/body.npz'); J=np.load('../hero/w/joints.npz'); A=mb['h1']; B=b['m1']
Wt=np.load('../hero/w/weights.npz'); nm=[str(x) for x in Wt['names']]; w=Wt['w']
def carry(p,sel):
    d=np.linalg.norm(A[sel]-p,axis=1); i=sel[np.argsort(d)]; i=i[:max(60,min(len(i),220))]; d=np.linalg.norm(A[i]-p,axis=1); g=np.exp(-(d/(d[len(i)//2]))**2); ca=(A[i]*g[:,None]).sum(0)/g.sum(); cb=(B[i]*g[:,None]).sum(0)/g.sum()
    H=((A[i]-ca)*g[:,None]).T@(B[i]-cb); U,S,Vt=np.linalg.svd(H); D=np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))]); R=Vt.T@D@U.T; s=np.sqrt((((B[i]-cb)**2).sum(1)*g).sum()/(((A[i]-ca)**2).sum(1)*g).sum()); return cb+s*(R@(p-ca)),s
out={}
for k in J.files:
    p=J[k]; grp=None
    if 'Hand' in k and k[-1].isdigit():
        f=k[:-1]; own=[i for i,n in enumerate(nm) if n.startswith(f)]; sel=np.where(w[:,own].sum(1)>.5)[0]
    elif 'Toe' in k or k.endswith('Foot'): sd=k[:4] if k.startswith('Left') else k[:5]; own=[i for i,n in enumerate(nm) if n in(sd+'Foot',sd+'ToeBase')]; sel=np.where(w[:,own].sum(1)>.5)[0]
    elif k in('headfront','HeadTop_End','Head'): sel=np.where(w[:,nm.index('Head')]>.8)[0]
    else: sel=np.arange(len(A))
    out[k],s=carry(p,sel)
old={}

for k in list(out):
    if k.startswith('Left'): r='Right'+k[4:]; out[r]=out[k]*[-1,1,1]
    elif not k.startswith('Right'): out[k]=out[k]*[0,1,1]
np.savez('body/joints2.npz',**out); s=700; im=Image.new('RGB',(s*4,s),'white'); G=ImageDraw.Draw(im)
def pan(q,ax,ay,c,sc,box=.3):
    for v in B[(np.abs(B-np.array(c))<box).all(1)]:
        x=q*s+s/2+(v[ax]-c[ax])*sc; y=s/2-(v[ay]-c[ay])*sc
        if q*s<=x<q*s+s: G.point((x,y),fill=(150,170,190))
    for k in out:
        j=out[k]; x=q*s+s/2+(j[ax]-c[ax])*sc; y=s/2-(j[ay]-c[ay])*sc
        if q*s<=x<q*s+s and 0<y<s and (np.abs(j-c)<box).all(): G.ellipse((x-3,y-3,x+3,y+3),fill=(220,30,30))
c=out['LeftHandMiddle2']; pan(0,0,2,c,3000,.13); pan(1,1,2,c,3000,.13); pan(2,1,2,out['LeftToeBase'],1800,.2); pan(3,1,2,out['Head'],1500,.25); im.save('shots/joints2.png')
