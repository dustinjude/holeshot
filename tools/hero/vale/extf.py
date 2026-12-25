# The free female sculpt as arrays, every level. python extf.py <bundle.blend> <out.npz>
import bpy,sys,numpy as np
def co(me): a=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',a); return a.reshape(-1,3)
def uv(me): a=np.zeros(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',a); return a.reshape(-1,2)
def polys(me):
    s=np.zeros(len(me.polygons),int); me.polygons.foreach_get('loop_start',s); n=np.zeros(len(me.polygons),int); me.polygons.foreach_get('loop_total',n); v=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',v); return s,n,v
bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); N='GEO-body_female_realistic'; o=bpy.data.objects[N]; me=o.data; out={'v0':co(me),'uv':uv(me)}; out['ps'],out['pn'],out['pv']=polys(me)
m=[x for x in o.modifiers if x.type=='MULTIRES'][0]; m.show_viewport=True
for l in (0,1,2):
    m.levels=l; o.update_tag(); bpy.context.view_layer.update(); q=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); out['m%d'%l]=co(q); c=polys(q)[2]; print(l,len(q.vertices),len(q.polygons))
    if l: out['q%d'%l]=c.reshape(-1,4)
for k in 'LR':
    q=bpy.data.objects[N+'.eye.'+k]; r=np.linalg.inv(np.array(o.matrix_world))@np.array(q.matrix_world); out['eye'+k]=co(q.data)@r[:3,:3].T+r[:3,3]
np.savez(sys.argv[2],**out)
