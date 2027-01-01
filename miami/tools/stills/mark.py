# Turns a portrait into the sixteen marks that keep a face the same from picture to picture:   python mark.py <work folder> <name> <picture> <left,top,right,bottom of the head>
# Writes <work>/w/face-<name>.npy. The square round the head should hold all of the hair and the chin, and nothing else that matters.
import sys, torch, torch.nn as nn, numpy as np
from PIL import Image
from safetensors.torch import load_file
from transformers import CLIPVisionModelWithProjection, CLIPImageProcessor
torch.set_grad_enabled(False)
W = sys.argv[1]
sd = {k[11:]: v.float() for k, v in load_file(W + '/dl/ip/face.safetensors').items() if k.startswith('image_proj.')}

class Look(nn.Module):
    def __init__(s, d, heads=20):
        super().__init__(); s.h = heads; s.norm1, s.norm2 = nn.LayerNorm(d), nn.LayerNorm(d)
        s.to_q, s.to_kv, s.to_out = nn.Linear(d, 64 * heads, bias=False), nn.Linear(d, 128 * heads, bias=False), nn.Linear(64 * heads, d, bias=False)
    def forward(s, x, q):
        x, q = s.norm1(x), s.norm2(q); k, v = s.to_kv(torch.cat([x, q], 1)).chunk(2, -1); sh = lambda t: t.view(1, t.shape[1], s.h, -1).transpose(1, 2)
        o = nn.functional.scaled_dot_product_attention(sh(s.to_q(q)), sh(k), sh(v)); return s.to_out(o.transpose(1, 2).reshape(1, q.shape[1], -1))

class Marks(nn.Module):
    def __init__(s, d=1280, out=2048, n=16, depth=4):
        super().__init__(); s.latents = nn.Parameter(torch.zeros(1, n, d)); s.proj_in, s.proj_out, s.norm_out = nn.Linear(1280, d), nn.Linear(d, out), nn.LayerNorm(out)
        s.layers = nn.ModuleList([nn.ModuleList([Look(d), nn.Sequential(nn.LayerNorm(d), nn.Linear(d, 4 * d, bias=False), nn.GELU(), nn.Linear(4 * d, d, bias=False))]) for _ in range(depth)])
    def forward(s, x):
        q, x = s.latents, s.proj_in(x)
        for a, f in s.layers: q = a(x, q) + q; q = f(q) + q
        return s.norm_out(s.proj_out(q))

m = Marks().eval(); m.load_state_dict(sd)
eye = CLIPVisionModelWithProjection.from_pretrained(W + '/dl/clip').float().eval()
for name, pic, box in zip(sys.argv[2::3], sys.argv[3::3], sys.argv[4::3]):
    im = Image.open(pic).convert('RGB').crop(tuple(int(v) for v in box.split(',')))
    h = eye(CLIPImageProcessor()(images=im, return_tensors='pt').pixel_values, output_hidden_states=True).hidden_states[-2]
    np.save(f'{W}/w/face-{name}.npy', m(h).numpy()); print(name, im.size, flush=True)
