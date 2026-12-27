"""Builds the ski: hull, deck, seat, cowl, mats, bars, jet and trim, and the pictures that go on it. Original design, drawn to the size and layout of a modern race runabout.
   python hull.py <scratch folder>   writes ski.npz (near and far shapes) and the two pictures into public/skis/.  Axes: x to the bow, y up, z to the right, metres."""
import sys,json,re,os,numpy as np
from form import *
from PIL import Image,ImageDraw
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=sys.argv[1]; PUB=os.path.join(HERE,'../../public/skis/'); FIT=open(os.path.join(HERE,'../../src/gfx/skis/fit.ts')).read()
num=lambda t:A([float(v) for v in re.findall(r"-?[\d.]+",t)])
fit=lambda k,sub:num(re.search(k+r":.*?\b"+sub+r": (\[[^\]]*\]|-?[\d.]+)",FIT).group(1))   # the numbers shared with the game
PIVOT,AXIS,GRIP,OUTW=fit('bars','pivot'),unit(fit('bars','axis')),fit('grip','at'),unit(fit('grip','out')); NOZ=fit('nozzle','pivot')

# finishes: rough, metal, coat; the last number is the moving part (0 hull, 1 bars, 2 nozzle) with .5 added where the paint picture counts
GEL=(.30,.0,1.,.5); GELB=(.38,0,.7,0); PLA=(.55,0,.12,0); RUB=(.82,0,0,0); VIN=(.60,0,0,.5); MAT=(.93,0,0,.5); ALU=(.34,1,0,0); STE=(.22,1,0,0)
BLACK=(.010,.0105,.012); DARK=(.018,.0185,.020); SOOT=(.006,.006,.0065); GREY=(.045,.046,.05); SILV=(.55,.56,.58)
part=lambda m,p:(m[0],m[1],m[2],p)

X=[-1.50,-1.30,-1.05,-.85,-.55,-.20,.10,.30,.50,.70,.90,1.10,1.28,1.42,1.53,1.60,1.64]
bondy=[.085,.085,.085,.085,.087,.092,.10,.108,.118,.13,.145,.162,.18,.195,.205,.212,.215]; bondz=[.545,.565,.582,.59,.60,.605,.605,.602,.595,.58,.55,.495,.42,.325,.225,.125,.03]
keel=[-.345,-.36,-.368,-.37,-.372,-.374,-.375,-.374,-.368,-.35,-.315,-.255,-.17,-.075,.02,.10,.16]
chy=[-.165,-.165,-.163,-.16,-.158,-.155,-.15,-.142,-.13,-.108,-.07,-.015,.05,.105,.15,.18,.20]; chz=[.50,.51,.52,.522,.522,.52,.515,.507,.492,.46,.405,.325,.235,.15,.08,.035,.008]
o=np.ones(len(X)); L=lambda a,b,t:A(a)*(1-t)+A(b)*t; k0=A(keel); zz=o*0
led=np.interp(X,[.7,1.5],[.024,.002])
HULL=Loft(X,[(k0,zz,.0*o,0,2),
 (L(k0,chy,.36),L(zz,chz,.36),.006*o,0,1),(L(k0,chy,.36)-.002,L(zz,chz,.36)+led,.006*o,.0,2),
 (L(k0,chy,.70)-.010,L(zz,chz,.70),.006*o,0,1),(L(k0,chy,.70)-.012,L(zz,chz,.70)+led,.006*o,.0,2),
 (A(chy)-.016,A(chz)-.012,.010*o,0,1),(A(chy)+.004,A(chz)+np.interp(X,[.7,1.6],[.022,.003]),.012*o,.006,5),
 (A(bondy)-.02,A(bondz)-.008,0*o,0,1)])

d1y=[.140,.172,.185,.185,.178,.178,.195,.232,.285,.325,.335,.315,.285,.255,.235,.222,.218]; d1z=[.528,.538,.552,.558,.564,.566,.562,.552,.535,.510,.470,.405,.325,.235,.150,.075,.015]
d2y=[.152,.180,.196,.197,.190,.190,.210,.258,.325,.375,.385,.360,.320,.280,.250,.230,.220]; d2z=[.475,.490,.500,.505,.508,.508,.502,.488,.462,.425,.375,.310,.235,.165,.100,.050,.010]
d3y=[.155,.165,.135,.060,.052,.052,.055,.110,.255,.345,.372,.355,.320,.282,.252,.231,.221]; d3z=[.455,.460,.468,.470,.470,.470,.462,.445,.415,.372,.318,.255,.190,.130,.078,.038,.008]
d4y=[.160,.165,.135,.060,.052,.052,.055,.115,.275,.385,.420,.398,.352,.302,.262,.235,.222]; d4z=[.300,.282,.272,.268,.262,.258,.258,.270,.290,.295,.265,.210,.150,.100,.058,.028,.006]
d5y=[.172,.232,.262,.262,.255,.255,.280,.340,.430,.482,.488,.455,.396,.328,.274,.239,.223]; d5z=[.255,.215,.236,.238,.238,.236,.236,.240,.238,.225,.195,.150,.105,.068,.038,.018,.004]
d6y=[.188,.318,.352,.350,.330,.325,.380,.470,.530,.548,.535,.488,.418,.342,.280,.241,.224]; d6z=[.200,.165,.196,.205,.205,.205,.205,.205,.195,.175,.145,.110,.075,.045,.025,.012,.003]
d7y=[.192,.328,.366,.365,.345,.345,.410,.520,.580,.582,.560,.506,.430,.350,.283,.243,.225]
R=np.interp(X,[1.1,1.6],[1,.1])
DECK=Loft(X,[(A(bondy)+.034,A(bondz)-.012,0*o,-.010*R,6),(d1y,d1z,.022*R,.002,4),(d2y,d2z,.020*R,0,4),(d3y,d3z,.028*R,0,6),(d4y,d4z,.034*R,0,4),(d5y,d5z,.05*R,.004*R,5),(d6y,d6z,.03*R,.006*R,4),(d7y,zz,0*o,0,1)])

class Deck(Loft):
    def section(s,x):
        P,t=super().section(x); k=max(0,(-1.455-x)/.045); P[:,1]=np.maximum(P[:,1]-k*k*.030,.118) if k>0 else P[:,1]; return P,t
DECK.__class__=Deck

SX=[-1.262,-1.25,-1.20,-1.10,-.95,-.82,-.755,-.715,-.68,-.58,-.44,-.25,-.05,.08,.16,.205,.215]; so=np.ones(len(SX))
sty=A([.425,.478,.523,.548,.556,.556,.546,.502,.474,.459,.455,.464,.500,.545,.575,.582,.56]); swz=[.07,.105,.132,.152,.166,.172,.172,.168,.163,.158,.155,.154,.150,.145,.138,.128,.11]
sbz=[.12,.150,.178,.200,.213,.217,.218,.218,.218,.217,.216,.215,.213,.210,.205,.195,.17]; sby=PchipInterpolator(X,A(d6y))(SX)+.012; sby[:3]=[.40,.375,.366]; dip=A([.01,.02,.025,.026,.026,.028,.028,.030,.032,.034,.034,.034,.030,.028,.028,.03,.02])
SEAT=Loft(SX,[(sby-.02,A(sbz)-.012,0*so,0,1),(sby+.004,A(sbz)+.004,.008*so,-.010,6),(sty-dip,swz,.022*so,-.006,6),(sty-.003,A(swz)*.45,.03*so,-.0015,3),(sty,0*so,0*so,0,1)])
CX=[.50,.515,.58,.70,.85,1.00,1.15,1.27,1.325,1.345]; co=np.ones(len(CX))
ccy=A([.690,.724,.720,.697,.652,.590,.517,.450,.416,.398]); csz=[.150,.180,.195,.200,.188,.160,.115,.062,.030,.008]; csy=A([.655,.686,.686,.664,.621,.565,.497,.437,.409,.396]); cez=[.180,.214,.226,.235,.225,.195,.145,.085,.045,.014]; cey=[.580,.584,.580,.560,.533,.495,.448,.412,.396,.391]
COWL=Loft(CX,[(A(cey)-.02,A(cez)-.02,0*co,0,1),(cey,cez,.010*co,-.006,6),(csy,csz,.018*co,.003,4),(csy+(ccy-csy)*.55-.004,A(csz)*.50,.014*co,0,1),(csy+(ccy-csy)*.55+.007,A(csz)*.43,.010*co,-.001,4),(ccy,0*co,0*co,0,1)])

# where each surface lies on the picture: left, top, width, height in pixels of 2048, then the stretch of x and the lines of the section it covers
N=2048; RECT={'deck':(8,8,2032,880,-1.50,1.64,0,7),'side':(8,900,2032,230,-1.50,1.64,6,7),'cowl':(8,1142,980,430,.50,1.345,0,5),'seat':(1000,1142,1040,430,-1.262,.215,0,4),'mat':(8,1584,1300,170,-1.06,.30,0,1),'aft':(1320,1584,420,170,-1.50,-1.06,0,1),'one':(1900,1960,40,40,0,1,0,1),'two':(1950,1960,40,40,0,1,0,1),'blank':(2000,1960,40,40,0,1,0,1)}
SPOT=lambda n:A([(RECT[n][0]+20)/N,(RECT[n][1]+20)/N])
SPAN={}
def even(loft,name,m=60):
    """how the lines of a section are spread over the picture: by how long each stretch is, taken over the whole craft"""
    r=RECT[name]; q=[loft.section(x) for x in np.linspace(r[4]+.02,r[4]+(r[5]-r[4])*.8,m)]; t=q[0][1]; l=np.mean([np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(a,axis=0),axis=1))]) for a,_ in q],0); a,b=np.interp([r[6],r[7]],t,l); SPAN[name]=(t,(l-a)/(b-a),b-a); return SPAN[name]
def uv(name,x,s):
    r=RECT[name]; t,l,_=SPAN[name] if name in SPAN else (A([r[6],r[7]]),A([0,1]),1); return np.stack([(r[0]+(np.asarray(x)-r[4])/(r[5]-r[4])*r[2])/N,(r[1]+np.interp(s,t,l)*r[3])/N],-1)
for n,l in(('deck',DECK),('side',HULL),('cowl',COWL),('seat',SEAT)): even(l,n)

def lay(loft,xs,name=None,s0=None,s1=None,C=BLACK,M=GEL,every=1):
    G,t=loft.grid(xs); k=np.arange(len(t)) if s0 is None else np.nonzero((t>=s0-1e-6)&(t<=s1+1e-6))[0]
    if every>1: keep=[i for i in k if (abs(t[i]-round(t[i]))<.075) or i in(k[0],k[-1])]; c=sorted(set(int(round(t[i])) for i in keep)); k=A(sorted({min((i for i in k),key=lambda i:abs(t[i]-q)) for q in c}|{k[0],k[-1]}))
    G=G[:,k]; t=t[k]; u=None if name is None else uv(name,np.repeat(A(xs)[:,None],len(t),1),np.repeat(t[None],len(xs),0)); return surface(G,uv=u,C=C,M=(*M[:3],0 if name is None else .5))
def stations(a,b,n,dense=()): 
    x=np.linspace(a,b,n)
    for c,w,m in dense: x=np.concatenate([x,np.linspace(c-w,c+w,m)])
    x=np.unique(np.round(x[(x>=a)&(x<=b)],4)); return x[np.concatenate([[True],np.diff(x)>.004])]
def louvre(x,y,z,l,w,a,C=SOOT): return move(box((l,.004,w),.0015,C,PLA),turn((0,0,1),a),(x,y,z))

def on(loft,x,s):
    P,t=loft.section(x); i=np.interp(s,t,np.arange(len(t))); return A([np.interp(i,np.arange(len(t)),P[:,k]) for k in range(3)])
def patch(loft,x0,x1,s0,s1,nx,ns,lift,name,C,M,inset=.012,edge=True,xs=None):
    """a slab that lies on a surface, `lift` thick, with a soft edge"""
    xs=np.linspace(x0,x1,nx) if xs is None else xs; ss=np.linspace(s0,s1,ns); G=A([[on(loft,x,s) for s in ss] for x in xs]); n=surface(G)['N'].reshape(G.shape); 
    s=surface(G+n*lift,C=C,M=M); r=RECT.get(name); 
    if name: 
        u,v=np.meshgrid(np.linspace(0,1,nx),np.linspace(0,1,ns),indexing='ij'); s['M'][:,3]=.5; s['UV']=np.stack([(r[0]+u*r[2])/N,(r[1]+v*r[3])/N],-1).reshape(-1,2)
    if not edge: return s
    ring=[(i,0) for i in range(nx)]+[(nx-1,j) for j in range(1,ns)]+[(i,ns-1) for i in range(nx-2,-1,-1)]+[(0,j) for j in range(ns-2,0,-1)]; c=G.reshape(-1,3).mean(0); T=A([G[i,j]+n[i,j]*lift for i,j in ring]); B0=A([G[i,j]-n[i,j]*.002 for i,j in ring]); out=T-c; B0=B0+unit(out)*lift*.5; m=len(ring); P=np.concatenate([T,B0]); F=[]
    for i in range(m): j=(i+1)%m; F+=[[i,m+i,m+j],[i,m+j,j]]
    e=shape(P,F,None,None,C,M); 
    if (e['N'][:m]*unit(out)).sum()<0: e=shape(P,A(F)[:,::-1],None,None,C,M)
    if name: e['UV'][:]=[(r[0]+2)/N,(r[1]+2)/N]; e['M'][:,3]=.5
    return join(s,e)

def number(loft,x0,x1,s0,s1,side,nx=5,ns=4,lift=.004):
    """a plate for the racing number that follows the bodywork; the picture is drawn by the game"""
    s=patch(loft,x0,x1,s0,s1,nx,ns,lift,None,(.8,.8,.8),(.42,0,.35,0)); s['M'][:nx*ns,3]=.25; u,v=np.meshgrid(np.linspace(0,1,nx),np.linspace(1,0,ns),indexing='ij'); s['UV'][:nx*ns]=np.stack([u,v],-1).reshape(-1,2); s['C'][nx*ns:]=.02
    if side<0: s=mirror(s); s['UV'][:nx*ns,0]=1-s['UV'][:nx*ns,0]
    return s
def tail(nx=5):
    y=np.linspace(-.105,.105,nx); xs=np.linspace(-1.452,-1.352,4); G=A([[on(DECK,x,np.interp(abs(z),[0,.2],[7,6.05]))*A([1,1,0])+A([0,0,z]) for z in y] for x in xs]); n=surface(G)['N']; n*=np.sign(n[:,1:2]); s=surface(G+n.reshape(G.shape)*.004,C=(.8,.8,.8),M=(.42,0,.35,.25)); 
    if s['N'][:,1].mean()<0: s['F']=s['F'][:,::-1]; s['N']*=-1
    u,v=np.meshgrid(np.linspace(1,0,4),np.linspace(0,1,nx),indexing='ij'); s['UV']=np.stack([v,u],-1).reshape(-1,2); return s
def bumper(n_side,ring):
    """the rubber rail over the joint of hull and deck, all the way round"""
    xs=stations(-1.44,1.638,n_side,((1.55,.09,8),)); py,pz=PchipInterpolator(X,bondy),PchipInterpolator(X,bondz); P=[[x,py(x)+.005,pz(x)] for x in xs]
    c=[[-1.538,.089,0],[-1.538,.089,.20],[-1.536,.089,.38],[-1.530,.089,.46],[-1.512,.089,.515],[-1.478,.09,.541]]; P=A(c+P+[[1.655,.222,0]]); d=unit(np.gradient(P,axis=0)); out=unit(np.cross(d,[0,1,0])); out*=np.sign((out*(P-A([-.2,0,0]))).sum(1,keepdims=True)+1e-9); sm=A([[-.012,-.036],[.010,-.034],[.020,-.022],[.022,0],[.020,.020],[.010,.032],[-.012,.036]])
    if ring<7: sm=sm[[0,2,4,6]]
    else: sm=A([[-.012,-.036],[.012,-.034],[.021,-.020],[.022,-.0075],[.0235,-.005],[.0235,.005],[.022,.0075],[.021,.020],[.012,.032],[-.012,.036]])
    G=P[:,None]+out[:,None]*sm[None,:,:1]+A([0,1,0])*sm[None,:,1:]; s=surface(G,C=DARK,M=RUB)
    if ring>=7: v=np.arange(len(s['P']))%len(sm); k=(v==4)|(v==5); s['UV'][k]=SPOT('one'); s['C'][k]=BLACK; s['M'][k]=(.35,0,.6,.5)   # the coloured line let into it
    return s

def transom(full):
    """the flat stern with its tunnel for the pump, and what closes the deck above it"""
    a,t=HULL.section(-1.50); b,_=DECK.section(-1.50); low=a[:,1:]; up=b[:,1:]; half=np.concatenate([low,up]); pts=[(z,y) for y,z in half]; poly=pts+[(-z,y) for z,y in pts[::-1]]
    from shapely.geometry import Polygon; body=Polygon(poly).buffer(0); ar=[(-.155,-.40),(-.155,-.215)]+[(-.155*np.cos(q),-.215+.150*np.sin(q)) for q in np.linspace(.1,np.pi-.1,14 if full else 6)]+[(.155,-.215),(.155,-.40)]; hole=Polygon(ar); g=body.difference(hole)
    s=plate(Polygon([(x,y) for x,y in g.exterior.coords]) ,.004,BLACK,GELB,axis=0,bevel=.0008); P=s['P']; P[:,[1,2]]=P[:,[2,1]]; s['N'][:,[1,2]]=s['N'][:,[2,1]]; s['F']=s['F'][:,::-1]; s=move(s,at=(-1.50,0,0))
    # the tunnel: an arch that runs forward into the dark
    q=A(ar[1:-1]); q=np.concatenate([[ar[0]],q,[ar[-1]]]); G=A([[(x,y,z) for z,y in q] for x in(-1.505,-1.40,-1.05)]); tn=surface(G,C=SOOT,M=PLA)
    if (tn['N'][:,1]*(tn['P'][:,1]+.30)).sum()>0: tn['F']=tn['F'][:,::-1]; tn['N']*=-1
    back=shape([(-1.05,-.40,-.155),(-1.05,-.40,.155),(-1.05,-.06,.155),(-1.05,-.06,-.155)],[[0,1,2],[0,2,3]],None,None,SOOT,PLA); back=back if back['N'][0,0]<0 else {**back,'F':back['F'][:,::-1],'N':-back['N']}
    return join(s,tn,back)

def jet(n):
    """pump, venturi and ride plate, which stay, and the steering nozzle, which swings"""
    x,y=NOZ[0],NOZ[1]; at=lambda s:move(s,at=(x,y,0)); st=[]
    st.append(at(lathe([(.20,.098),(.03,.098),(.022,.104),(-.002,.104),(-.004,.098),(-.004,.082)],n,(.42,.43,.45),ALU)))
    if n>10:
        for i in range(8): a=i/8*2*np.pi+.39; st.append(at(move(lathe([(-.010,.0),(-.010,.0065),(.0,.0065)],6,SILV,STE),at=(-.002,.092*np.cos(a),.092*np.sin(a)))))
        for a in(-.62,.62,np.pi-.62,np.pi+.62): st.append(at(move(box((.10,.012,.012),.003,(.4,.41,.43),ALU),at=(.05,.108*np.cos(a),.108*np.sin(a)))))
    # the plate the craft rides on, and its fins
    st.append(move(box((.60,.012,.27),.004,(.30,.31,.33),part(ALU,0)),turn((0,0,1),.012),(-1.33,-.362,0))); 
    if n>10:
        for z in(-.09,0,.09): st.append(move(box((.50,.012,.008),.003,(.34,.35,.37),ALU),at=(-1.34,-.371,z)))
        for z in(-.135,.135): st.append(move(box((.24,.075,.010),.003,DARK,PLA),at=(-1.50,-.318,z)))
        # the cable that turns it, the hose of the cooling water, two drain plugs, the eye for a rope
        st.append(tube([(-1.30,-.12,.13),(-1.42,-.125,.125),(-1.50,-.135,.108),(-1.545,-.15,.092)],.006,6,SILV,STE)); st.append(tube([(-1.40,-.10,-.10),(-1.47,-.09,-.105),(-1.505,-.10,-.10),(-1.51,-.12,-.085)],.009,6,SOOT,RUB))
        for z in(-.30,.30): st.append(move(lathe([(-.016,0),(-.016,.017),(-.010,.021),(0,.021)],10,DARK,PLA),at=(-1.502,-.13,z)))
        st.append(move(tube([(.004,0,-.026),(-.018,0,-.026),(-.034,0,-.018),(-.040,0,0),(-.034,0,.018),(-.018,0,.026),(.004,0,.026)],.0055,6,SILV,STE),at=(-1.50,.045,0)))
        for z in(-.42,.42): st.append(move(box((.012,.035,.10),.004,(.30,.012,.01),(.25,0,1,0)),at=(-1.503,.005,z)))
    P2=part(ALU,2); noz=[at(lathe([(.030,.088),(.028,.094),(-.012,.094),(-.045,.088),(-.115,.066),(-.150,.062),(-.158,.064),(-.160,.060),(-.156,.053),(-.09,.052),(-.02,.06)],n,(.50,.51,.53),P2))]
    noz.append(at(move(disc(A([0,0,0]),A([-1.,0,0]),.06,n,A([0,1.,0]),A([0,0,1.]),(.004,.005,.006),part(PLA,2)),at=(-.03,0,0))))
    if n>10:
        for s in(-1,1): noz.append(at(move(lathe([(-.010,0),(-.010,.013),(.010,.013),(.010,0)],10,SILV,part(STE,2)),basis((0,1,0),(1,0,0)),(0,.098*s,0)))); 
        noz.append(at(move(box((.075,.010,.022),.003,(.42,.43,.45),P2),turn((0,1,0),.0),(-.035,0,.096)))); noz.append(at(move(lathe([(0,.061),(-.004,.067),(-.012,.067),(-.016,.061)],n,(.62,.63,.65),part(STE,2)),at=(-.128,0,0))))
    return join(*st),join(*noz)

def bars(n):
    """everything that turns with the hands: tube, grips, levers, switch blocks, pad and display"""
    B,Gt,Pl,Al,St=part(PLA,1),part(RUB,1),part(PLA,1),part(ALU,1),part(STE,1); g=GRIP; q=OUTW; m=A([1,1,-1]); s=[]; root=PIVOT+AXIS*.155+A([0,0,0]); inner=g-q*.075; end=g+q*.066
    bend=root+A([-.012,.030,.10]); path=[root+A([0,-.004,0]),root+A([0,-.002,.045]),bend,inner*.6+bend*.4,inner,g]; t=np.linspace(0,1,14 if n>8 else 6); cs=CubicSpline(np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(A(path),axis=0),axis=1))]),A(path)); L1=np.linalg.norm(np.diff(A(path),axis=0),axis=1).sum(); half=cs(t*L1); one=[tube(half,.0112,n,(.03,.031,.034),part((.35,1,0,0),1),False)]
    grip=[tube([g-q*(.062-i*.0104) for i in range(13 if n>8 else 3)],[.0172+(.0012 if i%2 else 0) for i in range(13 if n>8 else 3)],n,(.012,.012,.013),Gt),tube([g-q*.068,g-q*.060],.0215,n,(.012,.012,.013),Gt),tube([g+q*.058,g+q*.070,g+q*.073],[.0205,.0205,.015],n,(.012,.012,.013),Gt)]; one+=grip
    if n>8:
        f=unit(np.cross(q,[0,1,0])); f=f*np.sign(f[0]); u=np.cross(q,f); u=u*np.sign(u[1]); Rb=np.stack([f,u,np.cross(f,u)],1)
        one.append(move(box((.042,.040,.052),.008,DARK,B),Rb,g-q*.098))                                                                    # the block of switches
    side=join(*one); s+=[side,mirror(side)]
    if n>8:
        s.append(tube([g-q*.085+f*.022-u*.006,g-q*.060+f*.052-u*.012,g-q*.020+f*.060-u*.014,g+q*.012+f*.054-u*.012],[.006,.0062,.0056,.0048],7,(.02,.02,.022),B,squash=.7))   # the throttle lever, under the right index finger
        gl=g*m; ql=q*m; fl=f*m; ul=u*m
        s.append(move(lathe([(0,0),(.010,0),(.010,.0085),(0,.0085)],10,(.55,.012,.012),part((.4,0,.3,0),1)),basis(-fl,ql),gl-ql*.098-fl*.022+ul*.008)); s.append(move(box((.012,.007,.012),.002,(.02,.30,.06),B),basis(-fl,ul),gl-ql*.098-fl*.021-ul*.009))    # stop and start
        s.append(tube([gl-ql*.110-fl*.010-ul*.018+A([-.012*np.cos(a)*.6,-.012-a*.0022,.012*np.sin(a)]) for a in np.linspace(0,20,64)],.0022,5,(.5,.012,.012),part((.45,0,.2,0),1),False))      # the coiled cord of the stop switch
        s.append(tube([g-q*.112,g-q*.125+A([.02,-.03,-.01]),A(PIVOT)+A([.03,.05,.03]),A(PIVOT)+A([.03,-.02,.01])],.0045,6,SOOT,part(RUB,1),False)); s.append(tube([gl-ql*.112,gl-ql*.125+A([.02,-.03,.01]),A(PIVOT)+A([.03,.05,-.03]),A(PIVOT)+A([.03,-.02,-.01])],.0045,6,SOOT,part(RUB,1),False))
    Rs=basis(AXIS,(1,0,0)); s.append(move(tube([(0,0,0),(.08,0,0),(.16,0,0)],[.030,.026,.024],n,DARK,B),Rs,PIVOT-AXIS*.02)); s.append(move(box((.034,.056,.115),.008,(.035,.036,.04),Al),Rs,root+AXIS*.004)); 
    face=basis(unit(A([-.55,.835,0])),(1,0,0)); s.append(move(box((.040,.062,.20),.012,(.014,.0145,.016),part((.7,0,0,0),1)),face,root+AXIS*.030+A([.004,0,0])))  # the pad over the clamp
    # the display: a small screen in a hooded frame just ahead of the pad, tilted up at the rider
    scr=basis(unit(A([-.80,.60,0])),(.6,.8,0)); c=root+AXIS*.030+A([.058,.016,0]); s.append(move(box((.022,.078,.134),.008,SOOT,part((.3,0,.6,0),1)),scr,c)); d=move(shape([(0,-.030,-.055),(0,-.030,.055),(0,.030,.055),(0,.030,-.055)],[[0,1,2],[0,2,3]],None,[(0,1),(1,1),(1,0),(0,0)],(0,0,0),(.12,0,1,1.375)),scr,c+A([-.80,.60,0])*.0118); 
    if d['N'][0]@A([-.8,.6,0])<0: d['F']=d['F'][:,::-1]; d['N']*=-1
    s.append(d); return join(*s)

def build(lod):
    """0 is what the player looks at all day, 1 is for the others near him and for shadows, 2 for far off"""
    P=[]; full=lod==0; ev=1 if full else 2; nx=[44,20,9][lod]
    if lod==0: DECK.rn=SEAT.rn=COWL.rn=2; HULL.rn=1
    else:
        for l in(HULL,DECK,SEAT,COWL): l.rn=0; l.rows=[(a,b,c,d,1 if lod==2 else max(1,min(2,n//3))) for a,b,c,d,n in l.rows]
    bow=((1.50,.13,8),) if full else (); hx=stations(-1.50,1.64,nx,bow); PR=lambda n:print(n,sum(len(q['F']) for q in P)) if '-v' in sys.argv else None; 
    P.append(both(lay(HULL,hx,None,0,5.95 if full else 6,C=BLACK,M=GELB))); P.append(both(lay(HULL,hx,'side',5.93 if full else 6,7,C=BLACK,M=GEL)))
    dx=stations(-1.50,1.64,nx,((-.95,.16,9),(.38,.22,9))+bow if full else (((-.95,.12,3),) if lod==1 else ())); P.append(both(lay(DECK,dx,'deck',C=BLACK,M=GEL)))
    P.append(both(bumper([44,16,7][lod],7 if full else 4))); P.append(transom(full)); PR('hull deck rail stern')
    sx=stations(-1.262,.215,[20,12,6][lod],((-.725,.06,7),(-1.235,.027,5),(.195,.02,4)) if full else ((-.725,.04,3),)); P.append(both(lay(SEAT,sx,'seat',C=DARK,M=VIN)))
    cx=stations(.50,1.345,[14,8,4][lod],((.515,.015,4),(1.32,.025,4)) if full else ()); P.append(both(lay(COWL,cx,'cowl',C=BLACK,M=GEL)))
    j,noz=jet([22,8,6][lod]); P.append(j); P.append(noz); PR('seat cowl jet'); P.append(bars([12,6,4][lod])); PR('bars')
    P+=[number(COWL,.74,1.03,1.16,1.90,k,*((6,4) if full else (2,2))) for k in(1,-1)]; P.append(tail(5 if full else 2))
    if lod==2: return join(*P)
    P.append(both(patch(DECK,-1.045,.275,3.17,3.95,40 if full else 8,5 if full else 2,.007,'mat',(.022,.0225,.024),MAT,xs=stations(-1.045,.275,34 if full else 8)[:] if False else None))); P.append(both(patch(DECK,-1.485,-1.075,2.12,4.6,14 if full else 3,9 if full else 3,.007,'aft',(.022,.0225,.024),MAT)))
    PR('mats')
    # sponsons: the blades on the hull's sides that hold it in a turn
    for sgn in(1,-1):
        a=[on(HULL,x,6.35) for x in np.linspace(-1.40,-.62,9 if full else 3)]; w=np.interp(np.linspace(0,1,len(a)),[0,.12,.75,1],[.030,.046,.040,.006]); G=[]
        for p,ww in zip(a,w): G.append([p+A([0,.030,-.010]),p+A([0,.028,ww*.55]),p+A([0,.006,ww]),p+A([0,-.020,ww*.94]),p+A([0,-.026,ww*.80]),p+A([0,-.022,-.012])])
        s=surface(A(G)[:,::-1],C=DARK,M=PLA); cap=[shape(A(G)[i],[[0,1,2],[0,2,3],[0,3,4],[0,4,5]],None,None,DARK,PLA) for i in(0,-1)]; cap[0]=cap[0] if cap[0]['N'][0,0]<0 else {**cap[0],'F':cap[0]['F'][:,::-1],'N':-cap[0]['N']}; s=join(s,*cap)
        if full: s=join(s,*[move(lathe([(-.003,0),(-.003,.007),(.004,.007)],7,SILV,STE),basis((0,0,-1),(1,0,0)),on(HULL,x,6.35)+A([0,.004,np.interp(x,[-1.40,-1.2,-.8,-.62],[.030,.044,.040,.006])+.001])) for x in(-1.28,-1.02,-.78)])
        P.append(s if sgn>0 else mirror(s))
    PR('sponsons')
    # the dash between seat and cowl
    G=[]; dxs=[.19,.22,.30,.40,.50,.60] if full else [.19,.40,.60]
    for x in dxs: t=np.interp(x,[.19,.22,.30,.42,.6],[.555,.590,.628,.662,.690]); w=np.interp(x,[.19,.3,.45,.6],[.150,.165,.172,.17]); b=on(DECK,x,5.9)[1]-.01; G.append([[x,b,w+.03],[x,t-.035,w+.012],[x,t-.008,w-.018],[x,t,w-.05],[x,t+.004,0]])
    P.append(both(surface(A(G),C=DARK,M=PLA)))
    if full:
        # vents: louvres let into the shoulder ahead of the knees, and two slots in the cowl
        for sgn in(1,-1):
            v=[patch(DECK,.36,.66,4.35,5.45,7,4,.0035,None,SOOT,PLA)]
            for x in np.linspace(.40,.62,5): p=on(DECK,x,4.45); q2=on(DECK,x-.045,5.4); d=q2-p; v.append(move(box((np.linalg.norm(d),.007,.034),.002,DARK,PLA),basis(d,(0,.5,1)),(p+q2)/2+unit(np.cross(d,A([1,0,0])))*0+A([0,.006,.014])))
            c=[patch(COWL,.66,.86,2.12,2.86,7,3,.0025,None,SOOT,PLA)]
            for x in(.69,.74,.79,.84): p=on(COWL,x,2.18); q2=on(COWL,x,2.82); d=q2-p; c.append(move(box((np.linalg.norm(d),.005,.030),.0015,DARK,PLA),basis(d,(.4,1,0)),(p+q2)/2+A([0,.006,0])))
            s=join(*v,*c); P.append(s if sgn>0 else mirror(s))
        # the nose: a rubber cap and the eye for the bow line
        P.append(move(box((.07,.085,.10),.024,DARK,RUB,(.75,.55)),at=(1.632,.214,0))); P.append(move(tube([(0,0,-.022),(.022,0,-.018),(.030,0,0),(.022,0,.018),(0,0,.022)],.005,6,SILV,STE,False),turn((0,0,1),-.7),(1.52,.055,0)))
        # the strap across the seat and its fittings
    return join(*P)
