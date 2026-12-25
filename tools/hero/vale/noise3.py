import numpy as np
from scipy.ndimage import map_coordinates
def vn(P,size,seed):  # smooth noise in space, -1..1, features about `size` metres across
    g=np.random.default_rng(seed).uniform(-1,1,(32,32,32)).astype(np.float32); q=(np.asarray(P,np.float32)/size).T.reshape(3,-1)
    return map_coordinates(g,q,order=3,mode='grid-wrap',prefilter=False).reshape(np.asarray(P).shape[:-1])*1.6
def fbm(P,size,seed,n=4,g=.5): return sum(vn(P,size/2**i,seed+i)*g**i for i in range(n))/sum(g**i for i in range(n))
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
