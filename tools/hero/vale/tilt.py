# She holds her head level: the picture's own head angle, put back by turning the head on the neck
import numpy as np
A=np.radians(4.5); PV=np.array([0,-6.,-1.5])
def tilt(P,d=False,at=None):
    q=np.asarray(P,float); r=q if at is None else at; k=np.clip((r[:,1]+13)/9,0,1); k=k*k*(3-2*k)*A; c,s=np.cos(k),np.sin(k); x=q-(0 if d else PV); return np.stack([x[:,0],x[:,1]*c+x[:,2]*s*-1*-1 if 0 else x[:,1]*c+x[:,2]*s*0+x[:,2]*s,x[:,2]*c-x[:,1]*s],1)+(0 if d else PV)
