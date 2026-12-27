"""Makes the skies in public/sky from photographs of real ones.

  python sky.py <folder with the .hdr files> <out folder> [noon gold dusk night]

The photographs are Poly Haven's "puresky" pictures (CC0, polyhaven.com/hdris), 8k .hdr:
  noon   kloofendal_48d_partly_cloudy_puresky     fair-weather cumulus
  gold   kloppenheim_06_puresky                   small clouds lit from below, rays
  dusk   belfast_sunset_puresky                   thin cloud after sunset
  night  kloofendal_38d_partly_cloudy_puresky     a mackerel sky, turned into a moonlit one by its colours alone

Each sky becomes two files. NAME.bin is the smooth part, 128 x 48 half floats: no banding, and it says how bright everything is. NAME.webp is what the
photograph has on top of that, the clouds, as a ratio on a log scale, so that eight bits are enough. The picture on screen is the product of the two.

Across: a full turn, the sun in the middle. Down the file: from straight up to the horizon, with twice the average detail at the horizon (see `rows`).
The sun itself is taken out: the game draws its own, so that light, shadow, glitter and disc agree."""
import sys
import numpy as np
import cv2
from PIL import Image

W, H = 6144, 768        # the clouds
BW, BH = 128, 48        # the smooth part
Y = np.array([.2126, .7152, .0722], np.float32)

# sun: where our sun goes in the photograph, degrees (across, up). cap: how bright the brightest cloud may be, over the middle of the picture.
# sat, con, hue: colour and contrast. clean: change the hue of the blue only. low: gain at the horizon. even: how much of the smooth part is kept.
# knee: where to start holding back.
SKIES = {
    'noon': dict(file='kloofendal_48d_partly_cloudy_puresky', sun=214.1, cap=11., sat=1.22, con=1.1, hue=(.78, 1.06, .97), clean=True, low=(1.22, 1.28, 1.38)),
    'gold': dict(file='kloppenheim_06_puresky', sun=210., cap=9., sat=1.6, con=1.15, hue=(1.1, .97, .95)),
    'dusk': dict(file='belfast_sunset_puresky', sun=216.2, cap=9., sat=2.0, con=1.35, hue=(1.05, .95, 1.06), knee=1.4),
    'night': dict(file='kloofendal_38d_partly_cloudy_puresky', sun=215.9, cap=7., sat=.8, con=1.5, hue=(.6, .84, 1.35), even=.5),
}


def rows(n):
    """Heights in radians of n rows, top row first. The inverse of v = 2s / (1 + s), s = height / 90 degrees, which the shader uses."""
    v = 1 - (np.arange(n) + .5) / n
    return (v / (2 - v)) * np.pi / 2


def resample(im, w, h, sun):
    ih, iw = im.shape[:2]
    full = iw // 2
    y = (np.pi / 2 - rows(h)) / np.pi * full - .5
    x = ((np.arange(w) + .5) / w - .5 + sun / 360) % 1 * iw - .5
    pad = np.concatenate([im[:, -8:], im, im[:, :8]], 1)
    mx, my = np.meshgrid((x + 8).astype(np.float32), y.astype(np.float32))
    return cv2.remap(pad, mx, my, cv2.INTER_AREA if w < iw / 4 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def blur(a, sx, sy):
    """Smooths across the seam as well. sx and sy in pixels."""
    k = int(sx * 3) + 1
    p = np.concatenate([a[:, -k:], a, a[:, :k]], 1)
    return cv2.GaussianBlur(p, (0, 0), sx, sigmaY=sy, borderType=cv2.BORDER_REPLICATE)[:, k:-k]


def make(name, src, out):
    o = SKIES[name]
    im = cv2.imread(f"{src}/{o['file']}.8k.hdr", -1)[..., ::-1].astype(np.float32)
    im = im[:im.shape[0] // 2 + 40]
    mid = np.median(im[:im.shape[0]] @ Y)
    im = np.maximum(im / mid, 1e-3)
    l = im @ Y
    cap = o['cap']                                              # the sun goes, and the glare round it is held to what a cloud can be
    im *= (cap * (1 - np.exp(-l / cap)) / l)[..., None]
    a = np.maximum(resample(im, W, H, o['sun']), 1e-3)
    l = (a @ Y)[..., None]
    a = np.maximum(l + (a - l) * o['sat'], l * .04)
    # The change of hue is for the blue: clouds keep the white they have, or they would look dyed.
    blue = np.clip((1 - a[..., :1] / a[..., 2:] - .08) / .45, 0, 1) if o.get('clean') else 1.
    a *= 1 + (np.array(o['hue'], np.float32) - 1) * blue
    el = rows(H)[:, None, None] * 180 / np.pi
    if 'low' in o:                                              # the damp air over the sea: brighter and paler toward the horizon
        k = np.exp(-el / 6).astype(np.float32)
        a *= 1 + (np.array(o['low'], np.float32) - 1) * k
    lg = np.log2(a)
    # The photograph's own fill below the real horizon shows as streaks in the last degree: fade the detail out there.
    foot = np.clip(1 - (el - .3) / 1.6, 0, 1).astype(np.float32)
    lg = lg + (blur(lg, W / 60, 1) - lg) * foot
    small = cv2.resize(lg, (W // 8, H // 4), interpolation=cv2.INTER_AREA)
    smooth = blur(small, W / 8 * 14 / 360, H / 4 * .045)
    if 'even' in o:                                             # moonlight reaches less far round the moon than daylight round the sun
        lg -= cv2.resize(smooth, (W, H), interpolation=cv2.INTER_LINEAR) * (1 - o['even'])
        smooth *= o['even']
    if 'knee' in o:                                             # a film holds the colour round a sun that has just set, where the photograph is far too bright to
        over = np.minimum(0, np.log2(o['knee']) - smooth.max(-1, keepdims=True)) * .72
        lg += cv2.resize(over, (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
        smooth = smooth + over
    base = cv2.resize(smooth, (BW, BH), interpolation=cv2.INTER_AREA)
    # Look the smooth part up exactly as the graphics card will, so that the two files multiply back to the picture.
    bx = (np.arange(W) + .5) / W * BW - .5
    by = (np.arange(H) + .5) / H * BH - .5
    p = np.concatenate([base[:, -1:], base, base[:, :1]], 1)
    mx, my = np.meshgrid((bx + 1).astype(np.float32), by.astype(np.float32))
    seen = cv2.remap(p, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    d = (lg - seen) * o['con']
    span = float(np.ceil(np.percentile(np.abs(d), 99.95) * 4) / 4)
    e = np.clip(.5 + d / (2 * span), 0, 1)
    Image.fromarray((e * 255 + .5).astype(np.uint8)).save(f'{out}/{name}.webp', quality=o.get('q', 90), method=6, use_sharp_yuv=True)
    # Brightness 1 is the light a flat white card gets from the whole sky.
    b = np.exp2(base)
    whole = np.exp2(cv2.resize(seen + d, (BW, BH), interpolation=cv2.INTER_AREA))
    el = rows(BH)
    edges = np.sin(np.concatenate([[np.pi / 2], (el[1:] + el[:-1]) / 2, [0]]))
    w = (edges[:-1] ** 2 - edges[1:] ** 2)[:, None]            # the share of a flat card's light that comes from each row
    b /= float(((whole @ Y).mean(1, keepdims=True) * w).sum())
    np.concatenate([np.array([span], np.float32).view(np.uint16), b.astype(np.float16).view(np.uint16).ravel()]).astype('<u2').tofile(f'{out}/{name}.bin')
    import os
    print(name, 'span', span, 'webp', os.path.getsize(f'{out}/{name}.webp') >> 10, 'KB', 'smooth max', float((b @ Y).max()), 'zenith', b[0].mean(0), 'horizon', b[-2].mean(0))


if __name__ == '__main__':
    for n in sys.argv[3:] or SKIES:
        make(n, sys.argv[1], sys.argv[2])
