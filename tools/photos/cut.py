# Cuts people out of their portraits: python cut.py <out folder> <picture>... (T: how many processor threads)
# The model is BiRefNet-portrait (MIT), as ONNX at dl_mat/birefnet.onnx in the folder this is run from. About 30 s a picture.
import sys,os,time,numpy as np,onnxruntime as o; from PIL import Image; from scipy import ndimage as nd
s=o.SessionOptions(); s.intra_op_num_threads=int(os.environ.get('T','3')); s.enable_cpu_mem_arena=False; S=o.InferenceSession('dl_mat/birefnet.onnx',s,providers=['CPUExecutionProvider']); I=S.get_inputs()[0]; ty=np.float16 if 'float16' in I.type else np.float32
os.makedirs(sys.argv[1],exist_ok=True)
for f in sys.argv[2:]:
    k=os.path.basename(f).rsplit('.',1)[0]; out=f'{sys.argv[1]}/{k}.png'
    if os.path.exists(out): continue
    t=time.time(); im=Image.open(f).convert('RGB').resize((1024,1024),Image.LANCZOS); a=np.asarray(im).astype(np.float32)/255; x=((a-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(ty)
    m=S.run(None,{I.name:x})[-1].astype(np.float32).squeeze(); m=1/(1+np.exp(-m)) if m.min()<-.01 or m.max()>1.01 else m
    # colours at the soft edge come from the nearest solid part of the person, so no light rim of the old background shows
    solid=m>.97; i=nd.distance_transform_edt(~solid,return_distances=False,return_indices=True); near=a[i[0],i[1]]; near=np.stack([nd.gaussian_filter(near[...,c],2) for c in range(3)],-1); w=np.clip((m-.35)/.6,0,1)[...,None]; rgb=a*w+near*(1-w)
    al=np.clip((m-.06)/.9,0,1); Image.fromarray((np.dstack([rgb,al])*255).round().clip(0,255).astype(np.uint8),'RGBA').save(out); print(k,'%.1fs'%(time.time()-t),'cover %.2f'%al.mean(),flush=True)
