#!/usr/bin/env python3
"""Sound for episode 02, part 1: recorded voices (ElevenLabs takes in assets/voices/ep02) + music bed + sfx.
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

# ---- music: enters with Taz, dream-filtered during the dive/1999, cut on « T'étais déjà vieille », back at the end ----
m = load('music.wav')[int(6.2 * SR):]
start = 5.6; s = int(start * SR)
bed = np.zeros((N, 2)); seg = m[: N - s]; bed[s:s + len(seg)] = seg
dreamy = sosfilt(butter(4, 900, 'low', fs=SR, output='sos'), bed, axis=0)
d = int(0.27 * SR); echo = dreamy.copy(); echo[d:] += dreamy[:-d] * 0.45; echo[2 * d:] += dreamy[:-2 * d] * 0.2
dw = ramp(14.8, 16.4) * (T < 25.0)
on = ramp(5.6, 5.9) * ((T < 25.0) + (T >= 31.0) * ramp(31.0, 31.6)) * (1 - ramp(EV['fadeOut'], EV['end']))
duck = 1 - 0.55 * vact
bedmix = (bed * (1 - dw)[:, None] + echo * dw[:, None] * 1.4) * (on * duck)[:, None]
mix += bedmix * 10 ** (-8 / 20)

# ---- tribunal: cold hall air, footsteps, the slap, the quote card ----
rng = np.random.default_rng(7)
air = sosfilt(butter(2, [300, 2500], 'band', fs=SR, output='sos'), rng.standard_normal((N, 2)), axis=0)
mix += air * 0.04 * band(0.0, 3.8, 0.3)[:, None]
for k in range(8):  # footsteps of the arriving man
    place('click-switch-01.wav', 0.15 + k * 0.19, -22)
place('whoosh-short-mid-01.wav', EV['slap'] - 0.14, -8)
place('slap_hard.wav', EV['slap'], -2, align='peak')
place('boom-punch-01.wav', EV['slap'], -10, align='peak')
place('whoosh-med-low-01.wav', 3.2, -14)  # police rush
place('boom-dramatic-reveal-01.wav', 3.8, -9, align='peak')
for k in range(14): place('typewriter-single-key-01.wav', 3.95 + k * 0.068, -16)

# ---- salon cuts ----
for c in (5.6, 8.7, 11.0, 12.9):
    place('whoosh-short-mid-01.wav', c - 0.12, -16)
place('click-switch-01.wav', 6.6, -10)  # headline pops
# dive into her head → 1999
place('whoosh-long-low-01.wav', 14.8, -7)
place('riser_hit.wav', 16.4, -8, align='peak')
place('boom-dramatic-reveal-01.wav', 16.4, -13, align='peak')
place('pen_circle.wav', 17.6, -12)  # the rail being drawn

# ---- the train: synthetic chug + horn ----
def chug(t0, t1, rate=3.2, db=-18):
    a, b = int(t0 * SR), int(t1 * SR); n = b - a; tt = np.arange(n) / SR
    noise = sosfilt(butter(2, [150, 1200], 'band', fs=SR, output='sos'), rng.standard_normal(n))
    env = (np.abs(np.sin(np.pi * rate * tt)) ** 6)
    sig = noise * env * 10 ** (db / 20) * 4
    mix[a:b] += np.stack([sig, sig], 1) * (np.minimum(1, tt / 0.4) * np.minimum(1, (n - np.arange(n)) / (0.4 * SR)))[:, None]
def horn(t0, dur=0.75, db=-13):
    n = int(dur * SR); tt = np.arange(n) / SR
    sig = sum(np.sign(np.sin(2 * np.pi * f * tt)) * 0.3 + np.sin(2 * np.pi * f * tt) for f in (311.0, 392.0, 466.0)) / 3
    sig = sosfilt(butter(2, 2200, 'low', fs=SR, output='sos'), sig)
    env = np.minimum(1, tt / 0.03) * np.minimum(1, (dur - tt) / 0.12)
    put(mix, np.stack([sig * env, sig * env], 1), t0, db, fo=0.0)
chug(17.6, 19.8, 3.0, -24)
chug(20.4, 25.0, 3.4, -21)
for h in EV['honk']: horn(h)
place('passby.wav', 20.6, -12)

# ---- back to the salon: the record stops, then the slipper ----
place('slap_hard.wav', 25.0, -10, src=0.03, dur=0.35)
place('swish.wav', 24.92, -9)
place('swish.wav', EV['slipper'] - 0.1, -3)
place('boom-wood-thud-01.wav', EV['slipper'] + 0.12, -5, align='peak')
place('slap_hard.wav', EV['slipper'] + 0.12, -10, src=0.03, dur=0.3)

mix *= 0.89 / max(1e-9, np.abs(mix).max())
wavfile.write(OUT, SR, (mix * 32767).astype(np.int16))
print('wrote', OUT)
