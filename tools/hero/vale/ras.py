import ctypes,numpy as np,os
_L=ctypes.CDLL(os.path.dirname(os.path.abspath(__file__))+'/_ras_c.so')
def raster(P,T,W,H):
    P=np.ascontiguousarray(P,np.float64);T=np.ascontiguousarray(T,np.int32);i=np.empty((H,W),np.int32);b=np.zeros((H,W,3),np.float32);z=np.empty((H,W),np.float32);q=lambda a:a.ctypes.data_as(ctypes.c_void_p);_L.raster(q(P),q(T),len(T),W,H,q(i),q(b),q(z));return i,b,z
def tris(F): F=np.asarray(F); t=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]); k=np.concatenate([np.arange(len(F))]*2); g=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2]); return t[g],k[g]
def normals(V,T):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); o=np.zeros_like(V); [np.add.at(o,T[:,k],n) for k in range(3)]; return o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-12)
def cam(V,W,H,f,dist,yaw=0,pitch=0,c=(0,0,0),shift=(0,0)):
    "turns the head by yaw and pitch (degrees) about c and photographs it from dist along +z with focal length f in pixels"
    a,b=np.radians(yaw),np.radians(pitch);Ry=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]);Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]);X=(V-np.array(c))@(Rx@Ry).T;w=1/(dist-X[:,2]);return np.stack([W/2+shift[0]+f*X[:,0]*w,H/2+shift[1]-f*X[:,1]*w,w],1)
def pick(A,T,i,b): m=i>=0; o=np.zeros(i.shape+A.shape[1:],np.float32); o[m]=(A[T[i[m]]]*b[m].reshape((-1,3)+(1,)*(A.ndim-1))).sum(1); return o,m
