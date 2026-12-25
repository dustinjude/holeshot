# Clothes cut from the body's own surface: keep the part where a rule is positive, trimmed exactly along its edge,
# remembering which body points every new point came from so it bends with him.
import numpy as np,scipy.sparse as sp
def adj(Q,n):
    e=np.r_[Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]; e=e[e[:,0]!=e[:,1]]; e=np.unique(np.sort(e,1),axis=0); A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); return e,A,sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
def normals(V,F):
    n=np.zeros_like(V)
    for f in F: 
        p=V[f]; c=np.zeros(3)
        for i in range(1,len(f)-1): c+=np.cross(p[i]-p[0],p[i+1]-p[0])
        n[f]+=c
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
def cut(V,F,fv,snap=.38):
    """V points, F faces (lists), fv rule per point (keep >0). Returns points, faces, matrix from old points."""
    N=len(V); M=sp.identity(N,format='lil'); P=V.copy(); f=fv.copy(); E={}
    for q in F:
        for a,b in zip(q,np.roll(q,-1)): E[(min(a,b),max(a,b))]=1
    best={}
    for a,b in E:
        if f[a]*f[b]<0:
            t=f[a]/(f[a]-f[b])
            for v,o,s in ((a,b,t),(b,a,1-t)):
                if s<snap and s<best.get(v,(9,))[0]: best[v]=(s,o)
    for v,(s,o) in best.items(): P[v]=V[v]*(1-s)+V[o]*s; M[v,v]=1-s; M[v,o]=s; f[v]=0
    pts=[p for p in P]; new={}; ex=[]
    def cross(a,b):
        k=(min(a,b),max(a,b))
        if k not in new: t=f[a]/(f[a]-f[b]); new[k]=len(pts); pts.append(P[a]*(1-t)+P[b]*t); ex.append((a,b,t))
        return new[k]
    G=[]
    for q in F:
        q=list(q); s=[f[v] for v in q]
        if max(s)<=0: continue
        if min(s)>=0: G.append(q); continue
        o=[]
        for i,v in enumerate(q):
            w=q[(i+1)%len(q)]
            if f[v]>=0: o.append(v)
            if f[v]*f[w]<0: o.append(cross(v,w))
        if len(o)>=3: G.append(o)
    C=M.tocsr()
    if ex:
        R=sp.vstack([C[a]*(1-t)+C[b]*t for a,b,t in ex]); Mx=sp.vstack([C,R]).tocsr()
    else: Mx=C
    used=np.unique(np.concatenate([np.array(g) for g in G])); re=-np.ones(len(pts),int); re[used]=np.arange(len(used)); G=[[int(re[v]) for v in g] for g in G]; return np.array(pts)[used],G,Mx[used]
def border(F):  # open edges, in face order, joined into loops
    c={}
    for q in F:
        for a,b in zip(q,q[1:]+q[:1]): c[(a,b)]=1
    nx={a:b for a,b in c if (b,a) not in c}; L=[]
    while nx:
        s=next(iter(nx)); l=[s]; v=nx.pop(s)
        while v!=s and v in nx: l.append(v); v=nx.pop(v)
        L.append(l)
    return L
def smooth(V,F,it,lam=.5,pin=None,amt=None):
    q=np.array([list(f)[:4]+[f[0]]*(4-len(f[:4])) if len(f)<4 else list(f)[:4] for f in F]); _,_,M=adj(q,len(V)); X=V.copy(); bd=np.zeros(len(V),bool)
    for l in border(F): bd[l]=True
    for _ in range(it):
        Y=X+lam*(M@X-X); 
        if pin is not None: Y[pin]=X[pin]
        X=Y if amt is None else X+(Y-X)*amt[:,None]
    return X

def fair(V,F,it=8,lam=.5,which=None):  # straighten the open edges along themselves
    X=V.copy()
    for k,l in enumerate(border(F)):
        if which is not None and not which(X[l]): continue
        p=X[l]
        for _ in range(it): p=p+lam*((np.roll(p,1,0)+np.roll(p,-1,0))/2-p); p=p-.53*((np.roll(p,1,0)+np.roll(p,-1,0))/2-p)*lam*2
        X[l]=p
    return X
