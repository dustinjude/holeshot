# Ocean swell over the real sea floor: how two long waves bend, slow, steepen and break on their way in. The solver is native/swell_solver.c.
#   python swell.py <depth_for_swell.npz from world.py> <solver> <out folder>
# Writes swell.bin: for each of the two swells the real and imaginary part (int8, 1/127 of the info's cap) on a 5 m grid, then how much it breaks.
import numpy as np, sys, subprocess, json, zlib, os, tempfile, concurrent.futures as cf
SRC, EXE, OUT = sys.argv[1:4]; d = np.load(SRC)['dep']; H, W = d.shape; d = d.reshape(H // 2, 2, W // 2, 2); land = (d < 0).mean((1, 3)) > .5; w = np.where(d < 0, 0, d).sum((1, 3)) / np.maximum(1, (d >= 0).sum((1, 3))); g = np.where(land, -3, np.maximum(.4, w)).astype(np.float32)
h, w_ = g.shape; G = 1024; pad = np.empty((G, G), np.float32); oz = (G - h) // 2; east = G - w_ - 4 # the open ocean goes on past the edge of the map to the east, north and south
yy = np.clip(np.arange(G) - oz, 0, h - 1); xx = np.clip(np.arange(G) - 4, 0, w_ - 1); pad[:] = g[np.ix_(yy, xx)]
edge = np.arange(G) - 4 >= w_; pad[:, edge] = np.maximum(pad[:, edge], 14)
tmp = tempfile.mkdtemp(); pad.tofile(tmp + '/dep.f32'); S = [(9., .42, .10), (5.5, .26, -.16)] # period s, height above rest m, angle
def run(i): T, a, t = S[i]; print(subprocess.run([EXE, tmp + '/dep.f32', str(G), '5', str(T), str(a), str(t), f'{tmp}/o{i}.f32'], capture_output=True, text=True).stdout.strip(), flush=True); return np.fromfile(f'{tmp}/o{i}.f32', np.float32).reshape(3, G, G)
with cf.ThreadPoolExecutor(2) as ex: R = list(ex.map(run, range(2)))
cut = lambda a: a[oz:oz + h, 4:4 + w_]; P = []; info = {'grid': [w_, h, 5], 'swells': []}
for (T, a, t), r in zip(S, R):
    re, im, br = map(cut, r); m = np.hypot(re, im); lim = np.where(g > 0, .36 * g, 0); k = np.minimum(1, lim / (m + 1e-6)); re, im = re * k, im * k; cap = float(np.percentile(np.hypot(re, im), 99.9)) * 1.1
    P += [np.clip(np.round(re / cap * 127), -127, 127).astype(np.int8), np.clip(np.round(im / cap * 127), -127, 127).astype(np.int8)]; info['swells'].append({'period': T, 'cap': round(cap, 4)})
    q = lambda x, z: round(2 * float(m[int((z + 2300) / 5) - 4:int((z + 2300) / 5) + 5, int((x + 2450) / 5) - 4:int((x + 2450) / 5) + 5].mean()), 2)
    print('swell', T, 's: trough to crest, open sea', q(2300, 200), 'off the beach', q(1750, -300), 'channel mouth', q(1750, 780), 'inside the cut', q(1300, 640), 'mid bay', q(-700, 300))
brk = np.clip(np.maximum(cut(R[0][2]), .6 * cut(R[1][2])) * 1.6, 0, 1); brk[np.hypot(cut(R[0][0]), cut(R[0][1])) < .05] = 0; P.append(np.round(brk * 127).astype(np.int8))
def dl(a): a = a.astype(np.uint8); return np.concatenate([a[:, :1], a[:, 1:] - a[:, :-1]], 1).tobytes()
z = zlib.compressobj(9, zlib.DEFLATED, -15); b = b''.join(dl(a) for a in P); open(OUT + '/swell.bin', 'wb').write(z.compress(b) + z.flush()); json.dump(info, open(OUT + '/swell.json', 'w')); print('swell.bin', len(b) // 1024, 'KB ->', os.path.getsize(OUT + '/swell.bin') // 1024, 'KB', info)
