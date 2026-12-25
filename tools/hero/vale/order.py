# The refined levels number their points by each face's first corner, which differs between the two sculpts: find who is who by refining one shape with both. python order.py <bundle> <female.npz> <male.npz> <male body.npz> <out>
import bpy,sys,numpy as np
from mathutils.kdtree import KDTree
b=np.load(sys.argv[2]); a=np.load(sys.argv[3]); mb=np.load(sys.argv[4]); P=b['m0'].astype(np.float32); out={}; bpy.ops.wm.open_mainfile(filepath=sys.argv[1])
def sub(n,l):
    o=bpy.data.objects[n]; o.data.vertices.foreach_set('co',P.ravel()); o.data.update(); [o.modifiers.remove(m) for m in list(o.modifiers)]; m=o.modifiers.new('s','SUBSURF'); m.levels=l; m.show_viewport=True; bpy.context.view_layer.update(); r=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); c=np.zeros(len(r.vertices)*3); r.vertices.foreach_get('co',c); v=np.zeros(len(r.loops),int); r.loops.foreach_get('vertex_index',v); return c.reshape(-1,3),v.reshape(-1,4)
for l in (1,2):
    cb,qb=sub('GEO-body_female_realistic',l); ca,qa=sub('GEO-body_male_realistic',l); k=KDTree(len(cb)); [k.insert(p,i) for i,p in enumerate(cb)]; k.balance(); r=[k.find(p) for p in ca]; j=np.array([x[1] for x in r]); print(l,'worst mm',max(x[2] for x in r)*1000,'one to one',len(np.unique(j))==len(j),'orders match the sculpts',(qb==b['q%d'%l]).all(),(qa==mb['q%d'%l]).all()); out['m%d'%l]=b['m%d'%l][j]; out['q%d'%l]=qa
new={k:a[k] for k in ('ps','pn','pv','uv')}; new.update(v0=b['v0'],m0=b['m0'],eyeL=b['eyeL'],eyeR=b['eyeR'],**out); np.savez(sys.argv[5],**new)
