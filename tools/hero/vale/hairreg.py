import numpy as np
AZ=[0,12,24,36,44,50,54,58,64,72,78,84,100,112,120,130,145,180]; YH=[10.2,10.25,10.0,9.7,9.1,7.7,6.2,3.6,1.6,1.4,3.4,4.5,4.6,3.4,.6,-2.2,-3.7,-4.4]
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def azim(X): return np.degrees(np.arctan2(X[...,0],X[...,2]-.5))
def above(X): "cm above the hairline; positive is hair"; return X[...,1]-np.interp(np.abs(azim(X)),AZ,YH)
def beardm(X):
    "where the short beard grows: 0 to 1"
    a=np.abs(azim(X)); y=X[...,1]; top=np.interp(a,[0,8,16,24,30,40,52,62,68,80,86],[-2.2,-2.2,-2.3,-2.6,-2.9,-2.3,-1.3,-.2,1.8,2.6,2.6]); low=np.interp(a,[0,25,45,60,72,80,86],[-10.4,-10.2,-9.0,-7.4,-5.6,-4.2,-3.2]); return ss(-.35,.45,top-y)*ss(-.5,.5,y-low)*ss(88,82,a)
def thickA(X):
    "how far the hair stands off the head, cm"
    y=X[...,1]; a=np.abs(azim(X)); top=ss(7.5,11.5,y); side=np.interp(y,[-4,0,4,7,9],[.18,.35,.55,.95,1.35]); t=side*(1-top)+top*np.interp(X[...,2],[-8,-3,4,8,10],[1.5,2.0,2.4,3.0,3.1]); return t*ss(-.1,1.3,above(X))

def thick(X):
    "how far his hair stands off the head, cm, read off the portrait: close at the sides, a little higher in front"
    y=X[...,1]; a=np.abs(azim(X)); top=ss(7.8,11.8,y); side=np.interp(y,[-4,0,4,7,9.5],[.07,.14,.30,.52,.95]); t=side*(1-top)+top*np.interp(X[...,2],[-8,-3,3,7,10],[1.0,1.35,1.75,2.05,2.25]); return t*ss(-.1,1.5,above(X))
def puff(V,N,f=thick,k=1.):
    "the head with its hair on"
    t=f(V)*k; t[11248:]=0; up=np.clip((V[:,1]-9)/4,0,1)[:,None]; D=N*(1-up*.45)+up*.45*np.array([.06,1,.35]); D/=np.maximum(np.linalg.norm(D,axis=1,keepdims=True),1e-9); return V+D*t[:,None]
