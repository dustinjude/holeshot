import os; os.environ.setdefault('GLOG_minloglevel','3')
import numpy as np,mediapipe as mp
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as Vi
_m=None
def lmk(img,task):
    "478 face points of an RGB picture: x y in pixels, z in the same scale; None if no face is seen"
    global _m
    if _m is None: _m=Vi.FaceLandmarker.create_from_options(Vi.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=task),num_faces=1,min_face_detection_confidence=.2,min_face_presence_confidence=.2))
    r=_m.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(img)));
    if not r.face_landmarks: return None
    h,w=img.shape[:2]; return np.array([[p.x*w,p.y*h,p.z*w] for p in r.face_landmarks[0]])
