import sys; sys.path.insert(0,'lib'); import numpy as np; from tilt import tilt
q=dict(np.load(sys.argv[1])); q['V']=tilt(q['V']); np.savez(sys.argv[2],**q)
