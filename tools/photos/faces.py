# Where the face is in each portrait, for framing: faces.py <face_landmarker.task> <out.json> <picture>...
import sys,os,json; import numpy as np,mediapipe as mp; from PIL import Image
from mediapipe.tasks import python as P; from mediapipe.tasks.python import vision as V
M=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=sys.argv[1]),num_faces=1,min_face_detection_confidence=.2,min_face_presence_confidence=.2))
def lmk(a,_):
    r=M.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(a))); h,w=a.shape[:2]
    return np.array([[p.x*w,p.y*h] for p in r.face_landmarks[0]]) if r.face_landmarks else None
o=json.load(open(sys.argv[2])) if os.path.exists(sys.argv[2]) else {}
for f in sys.argv[3:]:
    k=os.path.basename(f).rsplit('.',1)[0]
    if k in o: continue
    a=np.asarray(Image.open(f).convert('RGB').resize((1024,1024),Image.LANCZOS)); p=lmk(a,sys.argv[1]); x=y=0
    if p is None: a=a[:640,192:832]; p=lmk(np.asarray(Image.fromarray(a).resize((1024,1024))),sys.argv[1]); x,y=192,0; p=None if p is None else p*.625
    o[k]=None if p is None else [round(float(v)) for v in (p[:,0].min()+x,p[:,1].min()+y,p[:,0].max()+x,p[:,1].max()+y)]
    print(k,o[k],end='; ')
json.dump(o,open(sys.argv[2],'w'))
