# Makes the ground, concrete, wood and rock pictures of the shore.   python -I pics.py <folder with the downloads> <public/shore>
# Everything comes from Poly Haven (CC0): textures concrete_wall_008, dirty_concrete, wood_planks_grey, aerial_beach_01, grass_ground, asphalt_04, rock_boulder_dry,
# concrete_pavement_02, coral_stone_wall. Fetch <name>_diff_1k.jpg and <name>_disp_1k.jpg from https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/<name>/ first.
# A picture is evened out, so that no blotch gives the tiling away, and its average is moved to the same mid grey: the game multiplies it by the colour it wants.
import cv2, numpy as np, sys, os
SRC, OUT = sys.argv[1:3]; N = 1024; os.makedirs(OUT, exist_ok=True); total = 0
to = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); back = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-6, None) ** (1 / 2.4) - .055)
def blur(a, s): # wraps round, so the tile stays seamless
    k = int(s * 3); return cv2.GaussianBlur(np.pad(a, ((k, k), (k, k)) + ((0, 0),) * (a.ndim - 2), mode='wrap'), (0, 0), s)[k:-k, k:-k]
def load(n, kind): a = cv2.imread(f'{SRC}/{n}_{kind}_1k.jpg'); return to(cv2.resize(a, (N, N), interpolation=cv2.INTER_AREA)[:, :, ::-1].astype(np.float32) / 255) if kind == 'diff' else a[:, :, 0].astype(np.float32) / 255
def save(name, a, h, q=70, chroma=1., even=.7, size=150, contrast=1.):
    global total
    low = blur(a, size); m = a.mean((0, 1)); a = a * (m / np.maximum(low, .01)) ** even; m = a.mean((0, 1)); g = (a / m); l = g.mean(2, keepdims=True); g = l + (g - l) * chroma; g = np.maximum(1 + (g - 1) * contrast, .05)
    out = np.clip(back(np.clip(g * .36, 0, 1)) * 255 + .5, 0, 255).astype(np.uint8); cv2.imwrite(f'{OUT}/{name}.webp', out[:, :, ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
    h = h - blur(h, 120); lo, hi = np.percentile(h, [.5, 99.5]); h = np.clip((h - lo) / (hi - lo), 0, 1); cv2.imwrite(f'{OUT}/{name}-h.webp', (cv2.resize(h, (512, 512), interpolation=cv2.INTER_AREA) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 50])
    k = os.path.getsize(f'{OUT}/{name}.webp') + os.path.getsize(f'{OUT}/{name}-h.webp'); total += k; print(name, k // 1024, 'KB')
con = load('concrete_wall_008', 'diff'); dirt = load('dirty_concrete', 'diff'); d = np.minimum(1.15, dirt / blur(dirt, 60)) ** .55; save('concrete', con * d, load('dirty_concrete', 'disp') * .6 + load('concrete_wall_008', 'disp') * .4, 58, 1.2, .8)
save('wood', load('wood_planks_grey', 'diff'), load('wood_planks_grey', 'disp'), 56, 1., .5, 220, .9)
save('sand', load('aerial_beach_01', 'diff'), load('aerial_beach_01', 'disp'), 58, 1., .9, 90, 1.25)
save('grass', load('grass_ground', 'diff'), load('grass_ground', 'disp'), 34, .8, .85, 110)
save('asphalt', load('asphalt_04', 'diff'), load('asphalt_04', 'disp'), 30, 1., .9, 80)
save('rock', load('rock_boulder_dry', 'diff'), load('rock_boulder_dry', 'disp'), 56, 1., .5)
save('paving', load('concrete_pavement_02', 'diff'), load('concrete_pavement_02', 'disp'), 36, 1., .6)
save('coral', load('coral_stone_wall', 'diff'), load('coral_stone_wall', 'disp'), 56, 1., .5)
print('total', total // 1024, 'KB')
