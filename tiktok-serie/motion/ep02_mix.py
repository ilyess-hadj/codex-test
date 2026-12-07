#!/usr/bin/env python3
"""Sound for episode 02, part 1: the real courthouse footage, recorded voices (assets/voices/ep02), music bed,
real recordings (assets/real: steam train, whistle, waves, wind) + sfx.
usage: python3 ep02_mix.py out.wav [assets_dir]"""
import json, os, subprocess, sys
import numpy as np
import scipy.io.wavfile as wavfile
from scipy.signal import resample_poly, butter, sosfilt

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
ASSETS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'assets')
EV = json.load(open(os.path.join(HERE, 'ep02-events.json')))
N = int(EV['end'] * SR)
mix = np.zeros((N, 2)); voice = np.zeros((N, 2))
T = np.arange(N) / SR
_cache = {}

def load(name):
    if name in _cache: return _cache[name]
    path = os.path.join(ASSETS, name)
    if name.endswith('.wav'):
        sr, x = wavfile.read(path)
        x = x / (2147483648.0 if x.dtype == np.int32 else 32768.0)
        if x.ndim == 1: x = np.stack([x, x], 1)
        x = resample_poly(x, SR, sr, axis=0) if sr != SR else x
    else:  # mp3 voice takes: decode with ffmpeg
        raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', path, '-f', 's16le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.int16).reshape(-1, 2) / 32768.0
    _cache[name] = x
    return x

def put(dst, seg, t, db=0.0, fo=0.03, fi=0.0):
    seg = seg.copy(); s = int(t * SR)
    if s < 0: seg = seg[-s:]; s = 0
    seg = seg[: max(0, N - s)]
    n = min(len(seg), int(fo * SR))
    if n: seg[-n:] *= np.linspace(1, 0, n)[:, None]
    n = min(len(seg), int(fi * SR))
    if n: seg[:n] *= np.linspace(0, 1, n)[:, None]
    dst[s:s + len(seg)] += seg * 10 ** (db / 20)

def place(name, t, db=0.0, src=0.0, dur=None, fo=0.03, align=None):
    x = load(name); a = int(src * SR); b = len(x) if dur is None else a + int(dur * SR)
    seg = x[a:b]
    if align == 'peak': t -= np.argmax(np.abs(seg).sum(1)) / SR
    put(mix, seg, t, db, fo)

def ramp(t0, t1):
    return np.clip((T - t0) / max(1e-6, t1 - t0), 0, 1)

def band(t0, t1, a=0.15):
    return ramp(t0 - a, t0) * (1 - ramp(t1, t1 + a))

# ---- voices (exact spans of the takes, small pads) ----
for L in EV['lines']:
    x = load('voices/ep02/' + L['file'])
    a = int(max(0, L['src'] - 0.06) * SR); b = int((L['src'] + L['d'] + 0.12) * SR)
    put(voice, x[a:b], L['t'] - 0.06, 0.0, fo=0.06, fi=0.02)
pk = np.abs(voice).max(); voice *= 0.7 / max(pk, 1e-9)
# light presence: gentle high-shelf via difference with a lowpass
lo = sosfilt(butter(2, 3500, 'low', fs=SR, output='sos'), voice, axis=0)
voice = voice + (voice - lo) * 0.25
mix += voice
vact = np.convolve(np.abs(voice).mean(1) > 0.01, np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same').clip(0, 1)

# ---- the real courthouse footage: its own sound, leveled, ducked when Taz talks over the phone ----
CL = EV['clip']
raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-ss', str(CL['src0']), '-t', str(CL['frames'] / CL['fps']), '-i', os.path.join(ASSETS, 'ref_gifle_CLPRESS.mp4'),
                      '-af', 'highpass=f=90,acompressor=threshold=-30dB:ratio=3:attack=5:release=120,loudnorm=I=-18:TP=-2',
                      '-f', 's16le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
clip = np.frombuffer(raw, np.int16).reshape(-1, 2) / 32768.0
clipbus = np.zeros((N, 2)); n = min(len(clip), N); clipbus[:n] = clip[:n]
pa, pb = CL['pull']
phone = sosfilt(butter(2, [500, 3500], 'band', fs=SR, output='sos'), clipbus, axis=0) * 1.6   # heard through the phone speaker
cw = ramp(pa, pb)
clipbus = clipbus * (1 - cw)[:, None] + phone * (cw * (1 - 0.6 * vact))[:, None] * 0.6
clipbus *= (1 - ramp(9.6, 10.0))[:, None]
mix += clipbus * 0.85
place('boom-cinematic-impact-01.wav', 0.0, -14, align='peak')   # cold open hit

# ---- music: enters on the phone, dream-filtered during the dive/1999, cut on « T'étais déjà là », back at the end ----
m = load('music.wav')[int(6.2 * SR):]
start = 6.9; s = int(start * SR)
bed = np.zeros((N, 2)); seg = m[: N - s]; bed[s:s + len(seg)] = seg
dreamy = sosfilt(butter(4, 900, 'low', fs=SR, output='sos'), bed, axis=0)
d = int(0.27 * SR); echo = dreamy.copy(); echo[d:] += dreamy[:-d] * 0.45; echo[2 * d:] += dreamy[:-2 * d] * 0.2
dw = ramp(16.1, 17.7) * (T < 30.3)
on = ramp(6.9, 7.4) * ((T < 30.3) + (T >= 36.4) * ramp(36.4, 37.0)) * (1 - ramp(EV['fadeOut'], EV['end']))
on *= 1 - 0.45 * band(25.7, 30.3, 0.3)   # make room for the real train
duck = 1 - 0.55 * vact
bedmix = (bed * (1 - dw)[:, None] + echo * dw[:, None] * 1.4) * (on * duck)[:, None]
mix += bedmix * 10 ** (-9 / 20)

# ---- salon cuts ----
for c in (10.0, 12.3, 14.2):
    place('whoosh-short-mid-01.wav', c - 0.12, -16)
place('whoosh-med-mid-01.wav', 6.75, -12)   # the footage shrinks into the phone
# dive into her head → 1999
place('whoosh-long-low-01.wav', 16.1, -7)
place('riser_hit.wav', 17.7, -9, align='peak')

# ---- 1999, the paper diorama (real wind, real waves, real steam train) ----
M0 = EV['map0']
def real(name, t, db, src=0.0, dur=None, fi=0.2, fo=0.4, lp=None):
    x = load('real/' + name)[int(src * SR):]
    if dur: x = x[:int(dur * SR)]
    if lp: x = sosfilt(butter(2, lp, 'low', fs=SR, output='sos'), x, axis=0)
    put(mix, x, t, db, fo=fo, fi=fi)
real('wind.mp3', M0 - 0.4, -6, src=1.4, dur=2.2, fi=0.3, fo=0.8)                 # falling through the clouds
place('stamp.wav', M0 + 0.95, -4, align='peak'); place('boom-rock-impact-01.wav', M0 + 0.95, -9, align='peak')   # 1999 slams
place('boom-metal-impact-01.wav', M0 + 1.6, -10, align='peak'); place('boom-wood-thud-01.wav', M0 + 1.6, -6, align='peak')  # Niger rises
real('wind.mp3', M0 + 1.9, -16, src=6.2, dur=2.0, fi=0.3, fo=0.6)               # sand walls
for k in range(8): place('whoosh-short-low-01.wav', M0 + 2.0 + k * 0.11, -24)
place('pen_circle.wav', M0 + 2.1, -16)
real('wind.mp3', M0 + 3.2, -9, src=6.6, dur=1.6, fi=0.1, fo=0.6)                # swoop down behind the train
real('train_desert.mp3', M0 + 3.3, -2, src=10.0, dur=3.4, fi=0.5, fo=0.3, lp=2500)  # the little train, chugging
real('whistle.mp3', M0 + 3.5, -9, dur=1.4, fo=0.3)
for k in range(28): place('typewriter-single-key-01.wav', M0 + 3.3 + k * 0.11, -24)   # sleepers clicking in
real('waves.mp3', M0 + 6.2, -3, src=2.6, dur=2.4, fi=0.05, fo=0.8)               # reaching the Atlantic
place('boom-dramatic-reveal-01.wav', M0 + 6.45, -12, align='peak')
real('wind.mp3', 25.2, -12, src=1.6, dur=0.9, fi=0.05, fo=0.3)                   # whip to the train

# ---- the train in the desert: the real locomotive + whistle ----
real('train_desert.mp3', 25.55, 2, src=13.0, dur=4.9, fi=0.15, fo=0.4)
for h in EV['honk']: real('whistle.mp3', h - 0.05, -4, dur=1.5, fi=0.01, fo=0.25)

# ---- back to the salon: the record stops, then the slipper ----
place('slap_hard.wav', 30.3, -10, src=0.03, dur=0.35)
place('swish.wav', 30.22, -9)
place('swish.wav', EV['slipper'] - 0.1, -3)
place('boom-wood-thud-01.wav', EV['slipper'] + 0.12, -5, align='peak')
place('slap_hard.wav', EV['slipper'] + 0.12, -10, src=0.03, dur=0.3)

mix *= 0.89 / max(1e-9, np.abs(mix).max())
wavfile.write(OUT, SR, (mix * 32767).astype(np.int16))
print('wrote', OUT)
