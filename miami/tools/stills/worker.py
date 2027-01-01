# Pictures from words on this machine's processor, with one face kept the same from picture to picture.
#   python worker.py <work folder> [how many at most]        reads <work>/queue/*.json, writes <work>/out/<name>.png, and stops when the queue is empty
# A job: {name, prompt, w, h, seed, steps, [face: name of w/face-<name>.npy, hold: 0 to 1, after: steps before the face comes in], [init, strength, mask]}. Linear layers run as 8-bit whole numbers, the rest in full precision.
import sys,json,os,time,math,gc,glob,warnings; warnings.filterwarnings('ignore')
import torch,torch.nn as nn,numpy as np; from PIL import Image
from safetensors.torch import load_file
torch.set_grad_enabled(False); torch.set_num_threads(int(os.environ.get('T','4')))
W=sys.argv[1]; MOST=int(sys.argv[2]) if len(sys.argv)>2 else 99; M=W+'/dl/rv'; IP=W+'/dl/ip/face.safetensors'
from transformers import CLIPTokenizer,CLIPTextModel,CLIPTextModelWithProjection
from diffusers import UNet2DConditionModel,AutoencoderKL
t0=time.time(); t1,t2=CLIPTokenizer.from_pretrained(M+'/tokenizer'),CLIPTokenizer.from_pretrained(M+'/tokenizer_2'); emb={}
def enc(ps):                                                     # all the words of the queue at once: the two readers are big, and go away again
    ps=[p for p in dict.fromkeys(ps) if p not in emb]
    if not ps: return
    e=CLIPTextModel.from_pretrained(M+'/text_encoder',variant='fp16',use_safetensors=True).float().eval(); h={}
    for p in ps: h[p]=e(t1(p,padding='max_length',max_length=77,truncation=True,return_tensors='pt').input_ids,output_hidden_states=True).hidden_states[-2]
    del e; gc.collect(); e=CLIPTextModelWithProjection.from_pretrained(M+'/text_encoder_2',variant='fp16',use_safetensors=True).float().eval()
    for p in ps:
        n=len(t2(p).input_ids); o=e(t2(p,padding='max_length',max_length=77,truncation=True,return_tensors='pt').input_ids,output_hidden_states=True); emb[p]=(torch.cat([h[p],o.hidden_states[-2]],-1),o.text_embeds)
        if n>77: print('too many words (%d), the end is not read: %s'%(n,p[-90:]),flush=True)
    del e; gc.collect()
class Q8(nn.Module):
    def __init__(s,l):
        super().__init__(); w=l.weight.data.float(); sc=(w.abs().amax(1)/127).clamp(min=1e-9).double(); q=torch.quantize_per_channel(w,sc,torch.zeros(len(sc),dtype=torch.long),0,torch.qint8); s.p=torch.ops.quantized.linear_prepack(q,None if l.bias is None else l.bias.data.float())
    def forward(s,x): return torch.ops.quantized.linear_dynamic(x.float().contiguous(),s.p,reduce_range=False)
def jobs(): return sorted(glob.glob(W+'/queue/*.json'))
if not jobs(): sys.exit()
enc([json.load(open(q))['prompt'] for q in jobs()])
un=UNet2DConditionModel.from_pretrained(M+'/unet',variant='fp16',use_safetensors=True,torch_dtype=torch.float16).eval()
def q8(m,path=''):
    for k,c in list(m.named_children()):
        if isinstance(c,nn.Linear) and 'emb' not in path+k and not ('attn2' in path and k in ('to_k','to_v')) and c.weight.numel()>2e5: setattr(m,k,Q8(c))
        else:
            q8(c,path+k+'.')
            for n,p in list(c._parameters.items()):
                if p is not None and p.dtype==torch.float16: c._parameters[n]=nn.Parameter(p.data.float(),requires_grad=False)
q8(un); un.float(); un.to(memory_format=torch.channels_last); gc.collect()
# The face goes in beside the words: every cross attention also looks at sixteen marks made from a portrait. Its own keys and values, scaled by `hold`.
HOLD=[0.]; FACE=[None]; sd=load_file(IP); ipk={k:v.float() for k,v in sd.items() if k.startswith('ip_adapter.')}; del sd
class Both(nn.Module):
    def __init__(s,k,v): super().__init__(); s.k,s.v=k,v
    def __call__(s,attn,x,encoder_hidden_states=None,attention_mask=None,temb=None,*a,**kw):
        import torch.nn.functional as F
        b,n,_=x.shape; q=attn.to_q(x); d=q.shape[-1]//attn.heads; sh=lambda t:t.view(b,-1,attn.heads,d).transpose(1,2); q=sh(q); c=encoder_hidden_states
        o=F.scaled_dot_product_attention(q,sh(attn.to_k(c)),sh(attn.to_v(c)))
        if HOLD[0]>0 and FACE[0] is not None: f=FACE[0]; o=o+HOLD[0]*F.scaled_dot_product_attention(q,sh(F.linear(f,s.k)),sh(F.linear(f,s.v)))
        return attn.to_out[1](attn.to_out[0](o.transpose(1,2).reshape(b,n,-1)))
i=1; pr=dict(un.attn_processors)
for name in pr:
    if name.endswith('attn2.processor'): pr[name]=Both(ipk['ip_adapter.%d.to_k_ip.weight'%i],ipk['ip_adapter.%d.to_v_ip.weight'%i])
    i+=2 if name.endswith('attn2.processor') else 0
un.set_attn_processor(pr)
vae=AutoencoderKL.from_pretrained(M+'/vae',variant='fp16',use_safetensors=True).float().eval(); vae.enable_tiling(); vae.tile_latent_min_size=72; vae.tile_sample_min_size=576; SF=vae.config.scaling_factor
print('ready %.0fs, %d face layers'%(time.time()-t0,(i-1)//2),flush=True)
be=torch.linspace(.00085**.5,.012**.5,1000,dtype=torch.float64)**2; sg=((1-torch.cumprod(1-be,0))/torch.cumprod(1-be,0)).sqrt().numpy(); ls=np.log(sg)
def karras(n,s0=sg[-1],s1=sg[0],r=7): i=np.linspace(0,1,n); return np.append((s0**(1/r)+i*(s1**(1/r)-s0**(1/r)))**r,0)
for _ in range(MOST):
    q=jobs()
    if not q or os.path.exists(W+'/queue/stop'): break
    J=json.load(open(q[0])); enc([J['prompt']]); t=time.time(); w,h=J['w'],J['h']; g=torch.Generator().manual_seed(J['seed']); c,pool=emb[J['prompt']]; ids=torch.tensor([[h,w,0,0,h,w]],dtype=torch.float32); nz=lambda: torch.randn((1,4,h//8,w//8),generator=g)
    HOLD[0]=float(J.get('hold',.6)) if J.get('face') else 0.; FACE[0]=torch.from_numpy(np.load(W+'/w/face-'+J['face']+'.npy')).float() if J.get('face') else None
    def eps0(x,s):                                               # the clean picture as the model sees it at noise level s
        tt=torch.tensor([float(np.interp(np.log(s),ls,np.arange(1000)))]); e=un((x/math.sqrt(s*s+1)).contiguous(memory_format=torch.channels_last),tt,encoder_hidden_states=c,added_cond_kwargs={'text_embeds':pool,'time_ids':ids}).sample; return x-s*e
    n=J.get('steps',5); S=karras(n); x0=None; mk=None
    if J.get('init'):
        im=Image.open(J['init']).convert('RGB').resize((w,h),Image.LANCZOS); x0=vae.encode(torch.from_numpy(np.asarray(im)).float().permute(2,0,1)[None]/127.5-1).latent_dist.mode()*SF; st=J.get('strength',.5); full=karras(max(n,int(round(n/st)))); S=full[-(n+1):]
        if J.get('mask'): mk=torch.from_numpy(np.asarray(Image.open(J['mask']).convert('L').resize((w//8,h//8),Image.BILINEAR))).float()[None,None]/255
    x=nz()*S[0]+(0 if x0 is None else x0)
    for i in range(n):                                           # DPM++ SDE, two looks a step
        HOLD[0]=float(J.get('hold',.6)) if J.get('face') and i>=J.get('after',0) else 0.   # the scene takes shape first, then the face comes in
        a,b=S[i],S[i+1]; d=eps0(x,a)
        if b==0: x=d
        else:
            la,lb=-math.log(a),-math.log(b); m=la+.5*(lb-la); sm=math.exp(-m)
            def anc(f,t): u=min(t,math.sqrt(t*t*(f*f-t*t)/(f*f))); return math.sqrt(t*t-u*u),u
            sd,su=anc(a,sm); x2=(sd/a)*x-math.expm1(la+math.log(sd))*d+nz()*su; d2=eps0(x2,sm); sd,su=anc(a,b); x=(sd/a)*x-math.expm1(la+math.log(sd))*d2+nz()*su
        if mk is not None: x=mk*x+(1-mk)*(x0+(nz()*b if b>0 else 0))
        print(J['name'],i+1,'%.0fs'%(time.time()-t),flush=True)
    gc.collect(); o=vae.decode(x/SF).sample[0].permute(1,2,0).clamp(-1,1); Image.fromarray(((o+1)*127.5).round().byte().numpy()).save(f"{W}/out/{J['name']}.png"); print(J['name'],'done %.0fs'%(time.time()-t),flush=True)
    os.remove(q[0])
