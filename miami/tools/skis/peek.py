import sys,numpy as np; S='/tmp/claude-0/-home-user-holeshot/59e2e5d6-71cb-5bae-ba22-1413c0f8b7bf/scratchpad/rebuild/job/skis'; sys.path.insert(0,S); sys.argv=[sys.argv[0],S]+sys.argv[1:]
import ras,hull; b=hull.build(int(sys.argv[2]) if len(sys.argv)>2 else 0); print('triangles',len(b['F']),'corners',len(b['P'])); np.savez(S+'/ski-peek.npz',**b)
C=b['C']*3+.02; m={'P':b['P'],'F':b['F'],'N':b['N'],'C':C,'R':b['M'][:,0].clip(.25,1)}; W=(620,470)
v=[((-3.6,1.6,1.1),(-.3,.15,0),34),((-.1,.8,4.6),(0,.12,0),42),((3.4,1.5,2.0),(.2,.15,0),36),((-3.0,.25,.9),(-1.4,-.05,0),24),((-.2,5.2,.01),(0,0,0),38),((-1.2,1.7,-.9),(.35,.6,0),36),((3.0,.4,.5),(.8,.2,0),24),((-1.6,1.3,2.2),(-.5,.3,.2),34),((-.55,1.45,0),(.45,.75,0),40)]
ras.sheet([ras.render([m],*a,size=W,cull=True) for a in v],3,S+'/pics/hull.jpg')
