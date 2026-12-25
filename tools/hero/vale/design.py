# What each garment looks like, from where a point sits on it in the modelling pose. Colours are what the eye sees (0-255).
import numpy as np, pose as po
J=po.J; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); CY=np.array([14,186,212.]); PK=np.array([246,64,146.]); band=lambda v,a,b,e=.0008:ss(a-e,a+e,v)*(1-ss(b-e,b+e,v))
def mix(c,k,w): return c*(1-w[:,None])+np.asarray(k,float)*w[:,None]
def paint(name,B,ch,db,N=None):
    "B point in the modelling pose, ch piece, db metres to the nearest open edge"
    x,y,z=B.T; n=len(B); ax=np.abs(x)
    if name=='vest':
        c=np.tile([37,39,45.],(n,1)); fr=ch==0; zs=np.interp(y,[.95,1.1,1.25,1.42],[.004,-.004,-.012,-.012]); side=1-ss(.030,.034,np.abs(z-zs)); side=side*(y<1.33); c=mix(c,[60,63,70],side*.8); c=mix(c,[46,48,55],ss(1.462,1.466,y))
        for a,b in ((1.140,1.178),(1.196,1.212),(1.072,1.083)): c=mix(c,CY,band(y,a,b))
        c=mix(c,CY,band(y,1.236,1.262)*fr); c=mix(c,PK,band(y,1.124,1.1295)); c=mix(c,CY,band(y,1.460,1.4655))
        zp=fr*(ax<.0085); c=mix(c,[24,25,28],zp*1.); teeth=fr*(ax<.0032)*(np.sin(y*2*np.pi/.0045)>0); c=mix(c,[150,153,160],teeth*.9)
        c=mix(c,[25,26,30],1-ss(.0105,.0115,db)); c=mix(c,PK,band(db,.0115,.0140,.0004)); return c
    if name=='tee':
        c=np.tile([66,68,74.],(n,1)); nk=y>1.36; c=mix(c,[52,54,59],(1-ss(.0165,.0175,db))*nk); c=mix(c,[40,41,45],band(db,.0175,.0188,.0004)*nk*.8); 
        for d in (.019,.0225): c=mix(c,[44,45,50],band(db,d,d+.0011,.0004)*(~nk)*.8)
        return c
    if name=='shorts':
        c=np.tile([50,54,63.],(n,1)); K,H=J['LeftLeg'],J['LeftUpLeg']; t=np.clip((H[1]-y)/(H[1]-K[1]),-.2,1.2); cx=H[0]+(K[0]-H[0])*t; cz=H[2]+(K[2]-H[2])*t; out=ax>cx; zc=cz+np.interp(t,[-.1,.3,.65,1.0],[.012,.008,-.016,-.052]); d=(z-zc); c=mix(c,CY,band(d,-.013,.013)*out); c=mix(c,PK,band(d,.018,.0225)*out); hem=(y<.70)
        for q in (.021,.0245): c=mix(c,[33,36,43],band(db,q,q+.0011,.0004)*hem*.8*(np.abs(d)>.013))
        c=mix(c,[36,39,46],band(ax,.0,.0014,.0004)*.8*(y>.80)); return c
    if name=='upper':
        he,to=J['LeftFoot'],J['LeftToe_End']; dd=to-he; dd=dd*[1,0,1]; dd/=np.linalg.norm(dd); rt=np.array([dd[2],0,-dd[0]]); q=np.c_[ax,y,z]-he; al=q@dd; ac=q@rt; c=np.tile([40,41,46.],(n,1)); top=ss(.0,.012,.034-np.abs(ac-.002)); tong=band(al,.050,.150,.004)*top*(y>.045); c=mix(c,[54,56,62],tong); wob=al+.10*np.abs(ac-.002); lace=(np.sin(wob*2*np.pi/.0165)>.35)*tong*(np.abs(ac-.002)<.024); c=mix(c,[205,208,214],lace*.95); c=mix(c,[28,29,33],ss(.176,.184,al)*(y<.055)); c=mix(c,PK,(al<-.052)*band(y,.055,.080,.001)*(np.abs(ac)<.012)); c=mix(c,[27,28,32],1-ss(.006,.007,np.where(y>.055,db,1))); return c
    if name=='sole':
        c=np.tile(PK*.98,(n,1)); c=np.where((ch==1)[:,None],[70,72,78.],c); lo=(ch==0); c=mix(c,[250,190,220],band(y,.002,.0045,.0005)*lo); c=mix(c,[222,48,128],(1-ss(-.0150,-.0145,y))*lo); return c
