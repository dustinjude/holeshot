# Puts songs on the radio of his ski:
#   python miami/tools/song/pack.py <folder or files> [--to miami/public/song] [--hook dock-light=41.5] [--drop glass]
# Takes finished songs (flac, wav or mp3; if there are several of one song, the flac). Of each it cuts off a beginning too quiet to hear on the water, lets an end that breaks off
# fade, evens it out, brings it to the loudness of the others and packs it as an mp3 with frames of equal length, which src/audio/station.ts unpacks piece by piece while it loads.
# It also looks for the hook, the place where a song comes in after a silence. Then it writes songs.json, which is all the game knows about the songs: run it again with more of
# them and they are on the radio. Titles come from a station.json or songs.json beside the files or one folder up. Needs numpy, scipy, soundfile and ffmpeg.
import argparse, json, os, re, subprocess, tempfile
import numpy as np, soundfile as sf
from scipy import signal
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
SR, KBIT = 48000, 96
# How loud a song is above 330 Hz, which is all a phone's own speaker plays; how loud it may be at most with its bass; and how high its peaks may go.
PHONE, MOST, PEAK = -15.5, -11.5, -1.5

db = lambda v: 20 * np.log10(np.maximum(v, 1e-9))
high = lambda x, f, n=4: signal.sosfilt(signal.butter(n, f, 'high', fs=SR, output='sos'), x, axis=0)


# ---- measuring ----
def loudness(x):
    """How loud people find it (ITU-R BS.1770): the ear's weighting, then the average over everything that is not a pause."""
    a = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    a = signal.lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], a, axis=0)
    n = int(.4 * SR)
    e = np.array([(a[i:i + n] ** 2).mean(0).sum() for i in range(0, len(a) - n, n // 4)]) + 1e-12
    l = -.691 + 10 * np.log10(e)
    e, l = e[l > -70], l[l > -70]
    return -.691 + 10 * np.log10(e[l > -10.691 + 10 * np.log10(e.mean())].mean())


def level(x, every):
    """Decibels, once every so many seconds."""
    n = int(every * SR)
    m = x[:len(x) // n * n].reshape(-1, n, x.shape[1])
    return db(np.sqrt((m ** 2).mean((1, 2))))


def onsets(x):
    """How much new sound begins, a hundred times a second, and by how much the first of these values is late."""
    _, _, Z = signal.stft(x.mean(1), SR, nperseg=2048, noverlap=2048 - 480, boundary=None, padded=False)
    d = np.maximum(0, np.diff(np.log1p(200 * np.abs(Z)), axis=1)).mean(0)
    return np.append(0, d), 1024 / SR


def beat(x, a, b):
    """The strongest beat between these two seconds: just before it, so that it is not cut into."""
    o, late = onsets(x)
    i, j = max(0, int((a - late) * 100)), int((b - late) * 100)
    return max(0., (i + int(np.argmax(o[i:j]))) / 100 + late - .025)


# ---- where it begins, ends and is best ----
def beginning(x):
    """The first beat from which on it can be heard over an engine at idle."""
    l = level(x, .1)
    loud, power = np.percentile(l, 70), 10 ** (l / 10)
    ahead = np.array([power[i:i + 12].mean() for i in range(len(l))])
    ok = np.nonzero(10 * np.log10(ahead + 1e-12) > loud - 12)[0]
    at = ok[0] * .1 if len(ok) else 0
    return beat(x, at - .5, at + .6) if at >= .6 else max(0, np.argmax(l > loud - 25) * .1 - .05)


def ending(x):
    """Where the last sound is, and whether the song breaks off there."""
    l = level(x, .1)
    loud = np.percentile(l, 70)
    last = np.nonzero(l > loud - 34)[0][-1]
    return min(len(x) / SR, last * .1 + .5), l[max(0, last - 8):last + 1].mean() > loud - 12


def hook(x, every=.25):
    """The chorus: what comes back most often, is loud while it does, and is something new when it begins. Looked for in stretches of twelve seconds."""
    n = 8192
    f, t, Z = signal.stft(x.mean(1), SR, nperseg=n, noverlap=n - int(every * SR), boundary=None, padded=False)
    P, dt = np.abs(Z), t[1] - t[0]
    many, w, six = P.shape[1], int(12 / dt), int(6 / dt)
    if many < w * 2:
        return 0.
    # Which of the twelve notes sound, and how like each other any two moments are.
    C = np.zeros((12, many))
    for i, hz in enumerate(f):
        if 110 < hz < 2200:
            C[int(round(12 * np.log2(hz / 440))) % 12] += P[i]
    C = np.log1p(30 * C / (C.max() + 1e-9))
    C -= C.mean(0)
    C /= np.linalg.norm(C, axis=0) + 1e-9
    S = C.T @ C
    same = [np.convolve(np.diagonal(S, k), np.ones(w) / w, 'valid') for k in range(many - w + 1)]
    # The colour of the sound, to see where another part of the song begins.
    edges = np.geomspace(100, 9000, 25)
    B = np.array([10 * np.log10((P[(f >= a) & (f < b)] ** 2).sum(0) + 1e-9) for a, b in zip(edges, edges[1:])])
    l = level(x, dt)[:many]
    l = np.pad(l, (0, many - len(l)), 'edge') - np.median(l)
    best, at = -9, 0
    for i in range(six, many - w):
        again = [same[abs(j - i)][min(i, j)] for j in range(0, many - w, 2) if abs(j - i) >= w]
        if not again:
            continue
        before, after = B[:, i - six:i].mean(1), B[:, i:i + six].mean(1)
        new = np.sqrt(((after - before) ** 2).mean()) * (1 if after.mean() > before.mean() - .5 else .5)
        v = np.sort(again)[-3:].mean() + .035 * l[i:i + w].mean() + .05 * min(6, new) - (.12 if i > many * .72 else 0)
        if v > best:
            best, at = v, i * dt
    return round(beat(x, at - .8, at + .8), 2)


# ---- what is done to it ----
def press(x):
    """What a radio station does to a song so that its quiet parts are heard in a car: loud moments are held, slowly enough that nobody hears it work.
    The bass does not set it off."""
    n = SR // 1000
    e = (high(x, 180, 2)[:len(x) // n * n].reshape(-1, n, 2) ** 2).mean((1, 2))
    over = np.maximum(0, 10 * np.log10(np.maximum(e, 1e-12) / (np.percentile(e, 60) * .25)))
    g, held = 0., np.zeros(len(e))
    for i, v in enumerate(over):
        want = -.5 * v
        g += (want - g) * (.12 if want < g else .006)
        held[i] = g
    return x * 10 ** (np.interp(np.arange(len(x)) / n, np.arange(len(held)) + .5, held) / 20)[:, None]


def limit(x, top):
    """Holds the few highest peaks down, looking three milliseconds ahead. Peaks between two samples count as well."""
    peaks = np.abs(signal.resample_poly(x, 4, 1, axis=0)).max(1)[:len(x) * 4].reshape(-1, 4).max(1)
    n = 2 * int(.003 * SR) + 1
    return x / uniform_filter1d(maximum_filter1d(np.maximum(1, peaks / top), n), n)[:, None]


def read(f):
    x, sr = sf.read(f, always_2d=True, dtype='float64')
    if sr != SR:
        x = signal.resample_poly(x, SR, sr, axis=0)
    return x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1)


def pack(x, to):
    """Frames of equal length and nothing else in the file: no title, no table of contents."""
    with tempfile.TemporaryDirectory() as t:
        sf.write(t + '/x.wav', x, SR, subtype='FLOAT')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t + '/x.wav', '-ar', str(SR), '-ac', '2', '-c:a', 'libmp3lame', '-b:a', f'{KBIT}k',
                        '-compression_level', '0', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', t + '/x.mp3'], check=True)
        data = open(t + '/x.mp3', 'rb').read()
    open(to + '.new', 'wb').write(data)
    os.replace(to + '.new', to)
    return len(data)


def ready(f, at=None):
    """A song as it goes on the radio, where its hook is, and what was done to it."""
    x = read(f)
    t0, (t1, broken) = beginning(x), ending(x)
    x = x[int(t0 * SR):int(t1 * SR)].copy()
    a, b = int(.012 * SR), int((3.5 if broken else .3) * SR)
    x[:a] *= np.linspace(0, 1, a)[:, None]
    x[-b:] *= (np.cos(np.linspace(0, np.pi, b)) * .5 + .5)[:, None]
    at = hook(x) if at is None else at
    x = press(x)
    x = limit(x * 10 ** (min(PHONE - loudness(high(x, 330)), MOST - loudness(x)) / 20), 10 ** (PEAK / 20))
    return x, at, f'{t0:.1f} s cut from the front' + (', end faded' if broken else '')


# ---- which songs ----
bare = lambda f: re.sub(r'(\.\d+)?\.(flac|wav|mp3)$', '', os.path.basename(f))          # 02-marea-alta.1.flac: 02-marea-alta
key = lambda f: re.sub(r'^\d+[-_ ]+', '', bare(f))                                      # and that: marea-alta


def find(what):
    """The best file there is of every song, and the titles."""
    files, titles = {}, {}
    for w in what:
        d = w if os.path.isdir(w) else os.path.dirname(w)
        for f in (os.path.join(d, '..', 'songs.json'), os.path.join(d, 'songs.json'), os.path.join(d, 'station.json')):
            for s in json.load(open(f)) if os.path.exists(f) else []:
                if s.get('title') and (s.get('name') or s.get('file')):
                    titles[key(s.get('name') or s['file'])] = s['title']
        for f in sorted(os.path.join(w, n) for n in os.listdir(w)) if os.path.isdir(w) else [w]:
            if re.search(r'\.(flac|wav|mp3)$', f):
                files.setdefault(key(f), []).append(f)
    best = lambda f: ('mp3', 'wav', 'flac').index(f.rsplit('.', 1)[1])
    return {k: max(reversed(l), key=best) for k, l in files.items()}, titles


def main():
    p = argparse.ArgumentParser()
    p.add_argument('what', nargs='+')
    p.add_argument('--to', default=os.path.join(HERE, '../../public/song'))
    p.add_argument('--hook', action='append', default=[], help='key=seconds, if the place it finds is not the right one')
    p.add_argument('--drop', action='append', default=[], help='takes a song off the radio')
    a = p.parse_args()
    os.makedirs(a.to, exist_ok=True)
    index = os.path.join(a.to, 'songs.json')
    songs = {s['key']: s for s in json.load(open(index))} if os.path.exists(index) else {}
    files, titles = find(a.what)
    byhand = {k: float(v) for k, v in (h.split('=') for h in a.hook)}
    for k in a.drop:
        songs.pop(k, None); files.pop(k, None)
        if os.path.exists(os.path.join(a.to, k + '.mp3')):
            os.remove(os.path.join(a.to, k + '.mp3'))
    for k, f in files.items():
        try:
            x, at, done = ready(f, byhand.get(k))
        except Exception as e:
            print(f'{k:22} cannot be read: {e}')
            continue
        size = pack(x, os.path.join(a.to, k + '.mp3'))
        songs[k] = dict(key=k, title=titles.get(k, k.replace('-', ' ').capitalize()), secs=round(len(x) / SR, 2), hook=at, order=bare(f))
        print(f'{k:22} {len(x) / SR:5.1f} s, {done}, hook at {at:.1f} s, {size / 1e6:.2f} MB, {loudness(x):.1f} LUFS, through a phone {loudness(high(x, 330)):.1f}, '
              f'peak {db(np.abs(signal.resample_poly(x, 4, 1, axis=0)).max()):.1f} dB')
    rows = sorted(songs.values(), key=lambda s: s.get('order', s['key']))
    open(index + '.new', 'w').write('[\n' + ',\n'.join('  ' + json.dumps(s, ensure_ascii=False) for s in rows) + '\n]\n')
    os.replace(index + '.new', index)
    print(len(rows), 'songs in', os.path.abspath(a.to))


if __name__ == '__main__':
    main()
