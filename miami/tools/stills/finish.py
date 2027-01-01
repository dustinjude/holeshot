# The stills as the game shows them:   python finish.py <work folder>        reads <work>/out/*.png, writes public/still/*.jpg
import os, sys
import numpy as np
from PIL import Image
CROP = {'kesia-sheet': (60, 190, 708, 1324)}                         # closer in: left, top, right, bottom
WARM = {'linwood-pump': .8}                                          # how much of a low evening sun to lay over it, 0 to 1
NAMES = ['linwood-pump', 'kesia-white', 'kesia-cake', 'linwood-blanket', 'renan-eggs', 'philomene-line', 'kesia-sheet', 'renan-small']
to = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/still'); os.makedirs(to, exist_ok=True)
for n in NAMES:
    im = Image.open(f'{sys.argv[1]}/out/{n}.png').convert('RGB')
    if n in CROP: im = im.crop(CROP[n]).resize((768, 1344), Image.LANCZOS)
    if n in WARM:
        a = np.asarray(im, np.float32) / 255; l = a.mean(-1, keepdims=True); k = WARM[n]
        a = a * (1 + k * (np.array([1.16, .97, .72]) - 1)) + k * .07 * l ** 2 * np.array([1, .55, .1]); im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    im.save(f'{to}/{n}.jpg', quality=84, optimize=True, progressive=True)
