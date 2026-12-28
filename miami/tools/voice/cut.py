# Cuts a recording of several lines into one file a line. A line whose `how` is "radio" is made to sound like a marine radio, one that is "near" like somebody beside him.
#   python cut.py [--how near] <whisper folder> <folder with the lines json files, or one of them> <out folder> recording.wav key,key,key [recording.wav key,key ...]
# The length of each is written back into the file its line is in. --how makes all of them one or the other, to try things out.
import glob, json, re, subprocess, sys, os, tempfile
import numpy as np, soundfile as sf, torch, torchaudio
from difflib import SequenceMatcher
from scipy.signal import butter, sosfilt
from transformers import WhisperForConditionalGeneration, WhisperProcessor

torch.set_num_threads(2)
args = sys.argv[1:]
force = args.pop(args.index('--how') + 1) if '--how' in args else None
args = [a for a in args if a != '--how']
folder, lines, out = args[:3]
books = {f: json.load(open(f)) for f in (sorted(glob.glob(lines + '/*.json')) if os.path.isdir(lines) else [lines])}
voices = {k: l for b in books.values() for k, l in b.items()}
proc = WhisperProcessor.from_pretrained(folder)
ear = WhisperForConditionalGeneration.from_pretrained(folder).eval()
plain = lambda s: ''.join(c for c in s.lower().replace('-', ' ') if c.isalnum() or c == ' ').split()
NUM = {'56': 'fifty six', '2': 'two'}


def hear(x, sr, words=False):
    """What is said, and with `words` when each word is said."""
    y = torchaudio.functional.resample(torch.from_numpy(x.astype(np.float32)), sr, 16000).numpy()
    f = proc(y, sampling_rate=16000, return_tensors='pt', return_attention_mask=True)
    with torch.no_grad():
        if not words:
            return proc.batch_decode(ear.generate(f.input_features, max_new_tokens=200), skip_special_tokens=True)[0].strip()
        r = ear.generate(f.input_features, max_new_tokens=300, return_token_timestamps=True, return_dict_in_generate=True)
    ids, at = r['sequences'][0], r['token_timestamps'][0]
    got = []
    for i, t in zip(ids.tolist(), at.tolist()):
        if i >= proc.tokenizer.eos_token_id:
            continue
        s = proc.tokenizer.decode([i])
        if s.startswith(' ') or not got:
            got.append([s.strip(), t, t])
        else:
            got[-1][0] += s
        got[-1][2] = t
    return got


def radio(x, sr):
    """Small loudspeaker, a hard-driven microphone, and the click and hiss of the button."""
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-6) * .16
    x = sosfilt(butter(4, [360, 3300], 'band', fs=sr, output='sos'), x)
    # level it out: quiet words come up, loud ones are held
    env = np.sqrt(sosfilt(butter(1, 9, fs=sr, output='sos'), x ** 2).clip(1e-7))
    x = x * (.14 / np.maximum(env, .035)) ** .62
    x = np.tanh(x * 3.1) * .42
    x = sosfilt(butter(2, [330, 3500], 'band', fs=sr, output='sos'), x)
    r = np.random.default_rng(5)
    hiss = sosfilt(butter(2, [700, 4200], 'band', fs=sr, output='sos'), r.standard_normal(len(x) + int(sr * .34)))
    hiss /= np.abs(hiss).max()
    n, a, b = len(hiss), int(sr * .11), int(sr * .23)
    k = np.full(n, .035)
    k[:int(sr * .035)] = .3                                   # the button goes down
    k[n - b:] = .2 * np.linspace(1, .55, b)                   # it is let go: the squelch
    k[n - int(sr * .012):] *= np.linspace(1, 0, int(sr * .012))
    y = hiss * k
    y[a:a + len(x)] += x
    return y / np.abs(y).max() * .84


def near(x, sr):
    """Somebody two metres away on the water, raising their voice a little over an engine that idles. No room round it, no radio in it."""
    x = np.asarray(x, dtype=np.float64) / (np.sqrt(np.mean(x ** 2)) + 1e-6) * .12
    x = sosfilt(butter(2, 130, 'high', fs=sr, output='sos'), x)                    # out of doors nothing carries the lowest part of a voice
    # Speaking up moves a voice from its bottom to its middle. A phone plays only that, and an engine leaves it free.
    lift = lambda y, lo, hi, db: y + sosfilt(butter(1, [lo, hi], 'band', fs=sr, output='sos'), y) * (10 ** (db / 20) - 1)
    x = lift(lift(x, 150, 420, -3.5), 1500, 4200, 5.5)
    # The ends of sentences come up, shouted words are held: quick to hold, slow to let go.
    env, e, up, down = np.zeros(len(x)), 1e-4, np.exp(-1 / (.004 * sr)), np.exp(-1 / (.13 * sr))
    for i, v in enumerate(np.abs(x)):
        e = v + (e - v) * (up if v > e else down); env[i] = e
    x = x * (.3 / np.maximum(env, .05)) ** .66
    x = np.tanh(x * 1.5) / 1.5
    # The water sends it back once, a hundredth of a second later and dull.
    late = sosfilt(butter(1, 2600, 'low', fs=sr, output='sos'), np.concatenate([np.zeros(int(sr * .0062)), x]))[:len(x)]
    y = x + late * .2
    n = int(sr * .012)
    y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n)
    return y / np.abs(y).max() * .84


jobs = args[3:]
for wav, keys in zip(jobs[::2], jobs[1::2]):
    x, sr = sf.read(wav, dtype='float32')
    x = x if x.ndim == 1 else x.mean(1)
    heard = [(w, a, b) for word, a, b in hear(x, sr, True) for w in plain(NUM.get(''.join(c for c in word if c.isalnum()), word))]
    want, owner = [], []
    for k in keys.split(','):
        for w in plain(voices[k]['text']):
            want.append(w); owner.append(k)
    first, last = {}, {}
    for a, b, n in SequenceMatcher(None, want, [h[0] for h in heard], autojunk=False).get_matching_blocks():
        for i in range(n):
            k = owner[a + i]; first.setdefault(k, heard[b + i][1]); last[k] = heard[b + i][2]
    level = np.sqrt(np.convolve(x ** 2, np.ones(int(sr * .02)) / int(sr * .02), 'same'))
    ks = [k for k in keys.split(',') if k in first]
    print(os.path.basename(wav), 'found', len(ks), 'of', len(keys.split(',')))
    # The cut between two lines is where it is quietest between the last word of one and the first of the next.
    cuts = [0]
    for p, q in zip(ks, ks[1:]):
        a, b = int(last[p] * sr), int(max(first[q], last[p] + .1) * sr)
        a = max(cuts[-1], a - int(sr * .1)); b = min(len(x), b + int(sr * .15))
        cuts.append(a + int(np.argmin(np.convolve(level[a:b], np.ones(int(sr * .08)), 'same'))))
    cuts.append(len(x))
    for k, a, b in zip(ks, cuts, cuts[1:]):
        s, l = x[a:b], level[a:b]
        on = np.nonzero(l > max(l.max() * .045, .004))[0]
        s = s[max(0, on[0] - int(sr * .04)):on[-1] + int(sr * .1)]
        far = (force or voices[k].get('how', 'radio')) == 'radio'
        y = radio(s, sr) if far else near(s, sr)
        with tempfile.TemporaryDirectory() as t:
            sf.write(f'{t}/a.wav', y, sr)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{t}/a.wav', '-ac', '1', '-ar', '24000', '-b:a', '40k' if far else '56k',
                            '-map_metadata', '-1', f'{out}/{k}.mp3'], check=True)
        voices[k]['secs'] = round(len(y) / sr, 2)
        print(f"  {k:8} {len(y) / sr:4.1f} s {os.path.getsize(f'{out}/{k}.mp3') / 1000:5.1f} kB  heard: {hear(y, sr)}")
# Only the lengths are changed in the files; how they are laid out stays as it is.
done = {k for j in jobs[1::2] for k in j.split(',')}
for f, b in books.items():
    text = was = open(f).read()
    for k in done & set(b):
        text = re.sub(r'("%s":\s*\{[^{}]*?"secs":\s*)[\d.]+' % re.escape(k), lambda m: m.group(1) + str(voices[k]['secs']), text)
    if text != was:
        open(f, 'w').write(text)
