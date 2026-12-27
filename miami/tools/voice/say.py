# python say.py <jobs.json> <outdir> : makes each line of speech with a voice described in words, and logs how long it took.
import json,sys,time,os,torch,soundfile as sf,numpy as np
torch.set_num_threads(int(os.environ.get('T','3')))
from qwen_tts import Qwen3TTSModel
jobs=json.load(open(sys.argv[1])); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
t=time.time(); m=Qwen3TTSModel.from_pretrained('dl/qwen-vd',dtype=torch.bfloat16,device_map='cpu',attn_implementation='sdpa'); print('loaded %.0fs'%(time.time()-t),flush=True)
for j in jobs:
    p=f"{out}/{j['id']}.wav"
    if os.path.exists(p): continue
    torch.manual_seed(j.get('seed',1)); t=time.time()
    w,sr=m.generate_voice_design(text=j['text'],instruct=j['voice'],language='English',max_new_tokens=int(j.get('max',220)))
    a=np.asarray(w[0],np.float32); sf.write(p,a,sr); d=len(a)/sr
    print(f"{j['id']} {d:.1f}s of speech in {time.time()-t:.0f}s, peak {abs(a).max():.2f}",flush=True)
