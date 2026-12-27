"""Paints the ski and packs it: python paint.py <scratch folder>. Writes public/skis/ski-m.webp (red: second colour, green: first colour, blue: how open to the sky,
alpha: how dark and dull the finish is), ski-n.webp (the shape's fine relief) and <scratch>/ski.glb with three shapes: near, mid, far."""
import sys,copy,numpy as np; S=sys.argv[1]; sys.path.insert(0,S)
import hull; from hull import *; import bake,export
from scipy.interpolate import PchipInterpolator as PI
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); rng=np.random.default_rng(4)
two=np.zeros((N,N),np.float32); one=two.copy(); ao=np.ones((N,N),np.float32); dull=np.full((N,N),.5,np.float32); nrm=np.zeros((N,N,3),np.float32); nrm[...,2]=1; wor=nrm.copy(); have=np.zeros((N,N),bool)
fine={k:copy.copy(v) for k,v in dict(deck=DECK,side=HULL,cowl=COWL,seat=SEAT).items()}
for v in fine.values(): v.rn=9; v.rows=[(a,b,c,d,max(n,10) if n>1 else 1) for a,b,c,d,n in v.rows]
def field(name):
    """for every dot of a part's picture: x, the line of the section, metres along the section, and the place in space"""
    X0,Y0,w,h,x0,x1,s0,s1=RECT[name]; x=x0+(np.arange(w)+.5)/w*(x1-x0); t,l,L=SPAN[name]; q=(np.arange(h)+.5)/h; k=(t>=s0-1e-6)&(t<=s1+1e-6); s=np.interp(q,l[k],t[k]); P=np.zeros((h,w,3))
    step=8; xi=np.arange(0,w+step-1,step).clip(0,w-1); Q=[]
    for i in xi: p,tt=fine[name].section(x[i]); Q.append(np.stack([np.interp(s,tt,p[:,k]) for k in range(3)],-1))
    Q=A(Q); 
    for k in range(3): P[...,k]=CubicSpline(xi,Q[...,k],axis=0)(np.arange(w)).T if len(set(xi))==len(xi) else 0
    return np.broadcast_to(x,(h,w)),np.broadcast_to(s[:,None],(h,w)),np.broadcast_to((q*L)[:,None],(h,w)),P,(slice(Y0,Y0+h),slice(X0,X0+w)),lambda ss:np.interp(ss,t,l)*L
def relief(P,H):
    """the way the surface faces at every dot, with a relief of H metres on it"""
    dv,du=np.gradient(P,axis=(0,1)); lu=np.linalg.norm(du,axis=-1,keepdims=True)+1e-9; lv=np.linalg.norm(dv,axis=-1,keepdims=True)+1e-9; n=unit(np.cross(dv,du)); n*=np.sign((n*(P-A([0,.05,0])*1-P*A([1,0,0]))).mean()); hv,hu=np.gradient(H); return n,unit(n-du/lu*(hu[...,None]/lu)-dv/lv*(hv[...,None]/lv))
def blade(x,l,pts,e=.0011):
    """a stripe: pts are (x, middle, half width) in metres"""
    p=A(pts,float); c=PI(p[:,0],p[:,1])(x); w=PI(p[:,0],p[:,2])(x); d=w-abs(l-c); k=np.sqrt(1+PI(p[:,0],p[:,1]).derivative()(x)**2); m=sm(-e,e,d/k)*(w>1e-4); return np.where((x>=p[0,0])&(x<=p[-1,0]),m,0)
def noise(h,w,f): return nd.gaussian_filter(rng.standard_normal((h,w)),f)*f*3.5
for name in ('deck','side','cowl','seat'):
    x,s,l,P,at,L=field(name); h,w=x.shape; H=np.zeros((h,w)); a=np.zeros((h,w)); b=a.copy(); d=np.full((h,w),.5)
    if name=='deck':
        a=blade(x,l,[(-1.50,L(1.45),.017),(-.6,L(1.5),.019),(.05,L(1.52),.022),(.40,L(2.0),.030),(.75,L(3.3),.050),(1.05,L(4.4),.045),(1.30,L(5.1),.020),(1.46,L(5.4),.0)])
        b=blade(x,l,[(-1.50,L(1.45)-.030,.004),(-.6,L(1.5)-.032,.005),(.05,L(1.52)-.036,.006),(.40,L(2.0)-.050,.009),(.75,L(3.3)-.078,.014),(1.05,L(4.4)-.068,.012),(1.30,L(5.1)-.034,.006),(1.42,L(5.4)-.02,.0)])
        a=np.maximum(a,blade(x,l,[(-1.50,L(5.85),.020),(-1.35,L(5.85),.016),(-1.18,L(5.75),.0)])); b=np.maximum(b,blade(x,l,[(-1.50,L(5.85)-.032,.005),(-1.35,L(5.85)-.027,.004),(-1.2,L(5.75)-.02,.0)]))
        g=np.exp(-((s-.98)/.012)**2)*0; H-=.0012*g
    if name=='side':
        T=L(7); a=blade(x,l,[(-1.50,T*.66,.034),(-.4,T*.66,.030),(.6,T*.70,.018),(1.25,T*.74,.0)]); b=blade(x,l,[(-1.50,T*.40,.010),(-.4,T*.42,.009),(.5,T*.50,.005),(1.0,T*.56,.0)])
    if name=='cowl':
        a=blade(x,l,[(.50,L(3.62),.020),(.8,L(3.62),.019),(1.1,L(3.6),.015),(1.33,L(3.6),.009)]); b=blade(x,l,[(.50,L(3.62)-.030,.004),(.8,L(3.62)-.028,.004),(1.1,L(3.6)-.022,.003),(1.33,L(3.6)-.013,.002)])
        g=np.exp(-((s-.98)/.03)**2); H-=.002*g; d+=.3*g
    if name=='seat':
        pip=np.exp(-((l-L(2.0))/.0032)**2); H+=.0022*pip; a=sm(.35,.65,pip)
        for ss in(2.12,3.0): st=np.exp(-((l-L(ss))/.0016)**2); H-=.0016*st; dash=(np.modf(x/.007)[0]%1); H+=.0012*st*((dash<.62)&(dash>.05)); d+=.18*st
        H-=.0011*np.exp(-((l-L(1.06))/.002)**2); peb=noise(h,w,1.3)*.00010; mid=sm(3.02,3.08,s)*sm(-.70,-.68,x)*(1-sm(.05,.07,x)); rib=np.cos(x/.026*2*np.pi)**2; H+=peb+mid*rib*.0011; d+=.10*mid*(1-rib)+peb*600
        step=sm(.0,.02,.0225-abs(x+.715)); H-=.0008*np.exp(-((x+.665)/.002)**2)*(s>1.1)
    if name!='seat': d+=noise(h,w,24)*.02
    n0,n1=relief(P,nd.gaussian_filter(H,.6)); wor[at]=n1; have[at]=True; one[at]=a; two[at]=b*(1-a); dull[at]=d
def mat(name,ph):
    X0,Y0,w,h,x0,x1,_,_=RECT[name]; W=x1-x0; Hh=.205 if name=='mat' else .30; u,v=np.meshgrid((np.arange(w)+.5)/w*W,(np.arange(h)+.5)/h*Hh); q=.024; f=lambda c:abs(((c/q)%1)-.5)*q; g=np.minimum(f((u+v*1.0)*.7071),f((u-v*1.0)*.7071)); ed=np.minimum(np.minimum(u,W-u),np.minimum(v,Hh-v)); m=sm(.012,.014,ed); gr=(1-sm(.0008,.0022,g))*m+np.exp(-((ed-.012)/.0016)**2)
    H=-.0018*gr+noise(h,w,1.0)*.00006; hv,hu=np.gradient(nd.gaussian_filter(H,.5)); n=np.stack([-hu/(W/w),-hv/(Hh/h),np.ones_like(H)],-1); at=(slice(Y0,Y0+h),slice(X0,X0+w)); nrm[at]=unit(n); dull[at]=.5+.42*gr.clip(0,1); hem=np.exp(-((ed-.0075)/.0016)**2); one[at]=0; two[at]=0
mat('mat',0); mat('aft',0)
for nme,m in(('one',one),('two',two)): r=RECT[nme]; m[r[1]-8:r[1]+48,r[0]-6:r[0]+46]=1

near=hull.build(0); P,F,UV,Nn=[near[k] for k in('P','F','UV','N')]; tx=abs(near['M'][:,3]%1-.5)<.01
half=F[(P[F][:,:,2].min(1)>=-1e-6)&tx[F].all(1)]
tri,ba=bake.raster(UV,half,N); m=tri>=0; T,B,Nf=bake.frame(P,half,UV,Nn,tri[m],ba[m]); k=have[m]; c=np.zeros((m.sum(),3)); M=np.stack([T,B,Nf],2); c[k]=np.linalg.solve(M[k],wor[m][k][...,None])[...,0]; c[~k]=nrm[m][~k]; c=unit(c); bad=c[:,2]<.35; print('dots',m.mean(),'odd',bad.mean(),{r:round(float(bad[(lambda z:z[m])(np.pad(np.ones((RECT[r][3],RECT[r][2]),bool),((RECT[r][1],N-RECT[r][1]-RECT[r][3]),(RECT[r][0],N-RECT[r][0]-RECT[r][2]))))].mean()),3) for r in('deck','side','cowl','seat','mat')}); c[bad]=(0,0,1); full=np.zeros((N,N,3),np.float32); full[...,2]=1; full[m]=c
full=bake.spread(full,m); far=nd.distance_transform_edt(~m)>12; full[far]=(0,0,1)
# how open to the sky each dot is, looked at from the dot with the rest of the craft in the way
occ=F[(near['M'][F[:,0],3]<1)]; bake.init(P,occ); H=N//2; t2,b2=bake.raster(UV,half,H); m2=t2>=0; q=half[t2[m2]]; p=(P[q]*b2[m2][...,None]).sum(1); n=unit((Nn[q]*b2[m2][...,None]).sum(1)); o=bake.ao(p+n*.004,n,64,.55); im=np.zeros((H,H),np.float32); im[m2]=o; im=bake.spread(im,m2); im=nd.gaussian_filter(im,1.2); im[nd.distance_transform_edt(~m2)>10]=1
ao=np.array(Image.fromarray(im).resize((N,N),Image.BICUBIC)); print('open',o.min(),o.mean())
two=two*m; one=one*m; sp=nd.distance_transform_edt(~m)<14; one=np.where(m|~sp,one,bake.spread(one,m)); two=np.where(m|~sp,two,bake.spread(two,m)); 
for nme,mm in(('one',one),('two',two)): r=RECT[nme]; mm[r[1]-8:r[1]+48,r[0]-6:r[0]+46]=1
for nme in('one','two','blank'): r=RECT[nme]; ao[r[1]-8:r[1]+48,r[0]-6:r[0]+46]=1; full[r[1]-8:r[1]+48,r[0]-6:r[0]+46]=(0,0,1)
by=lambda a:(np.clip(a,0,1)*255).round().astype(np.uint8)
Image.fromarray(np.dstack([by(two),by(one),by(ao),by(dull)]),'RGBA').save(PUB+'ski-m.webp',quality=86,alpha_quality=70,method=6,exact=True)
Image.fromarray(by(full*.5+.5)).save(PUB+'ski-n.webp',quality=90,method=6); Image.fromarray(np.dstack([by(two),by(one),by(ao)])).save(S+'/pics/ski-m.png'); np.save(S+'/ski-l0n.npy',full)
# the shapes. colour: square root of the paint and the roughness; fin: metal, coat, which part moves, what is drawn on it
out=[]
for i,nm in enumerate(('near','mid','far')):
    if i: import importlib; importlib.reload(hull)
    s=hull.build(i) if i else near; q=s['M'][:,3]; pt=np.floor(q+1e-6); fr=q-pt; kind=np.where(abs(fr-.25)<.05,.5,np.where(abs(fr-.375)<.05,1,0)); tex=abs(fr-.5)<.05; uv=np.where((tex|(kind>0))[:,None],s['UV'],hull.SPOT('blank')); bake.init(s['P'],s['F'][(q[s['F'][:,0]]<1)]); o=bake.ao(s['P']+s['N']*.006,s['N'],48,.45); o=np.where(tex,1,o); 
    out.append((nm,dict(P=s['P'],N=s['N'],F=s['F'],UV=uv,C=np.concatenate([np.sqrt(s['C'].clip(0,1)),s['M'][:,:1]],1),_FIN=np.stack([s['M'][:,1],s['M'][:,2],pt/2,kind],1),_OPEN=o[:,None]))); print(nm,len(s['F']),len(s['P']))
export.write(S+'/ski.glb',out,{})
