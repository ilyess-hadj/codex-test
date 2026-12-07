#!/usr/bin/env python3
"""Sound for the signature flashback scene (captions carry the lines; no voices yet).
usage: python3 scene_mix.py out.wav [assets_dir]"""
import json, os, sys
import numpy as np
import scipy.io.wavfile as wavfile
from scipy.signal import resample_poly, butter, sosfilt

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
ASSETS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'assets')
EV = json.load(open(os.path.join(HERE, 'scene-events.json')))
N = int(EV['end'] * SR)
mix = np.zeros((N, 2))
T = np.arange(N) / SR

def load(name):
    sr, x = wavfile.read(os.path.join(ASSETS, name))
    x = x / (2147483648.0 if x.dtype == np.int32 else 32768.0)
    if x.ndim == 1: x = np.stack([x, x], 1)
    return resample_poly(x, SR, sr, axis=0) if sr != SR else x

def place(name, t, db=0.0, src=0.0, dur=None, fo=0.03, align=None):
    x = load(name); a = int(src * SR); b = len(x) if dur is None else a + int(dur * SR)
    seg = x[a:b].copy()
    if align == 'peak': t -= np.argmax(np.abs(seg).sum(1)) / SR
    s = int(t * SR)
    if s < 0: seg = seg[-s:]; s = 0
    seg = seg[: max(0, N - s)]
    n = min(len(seg), int(fo * SR))
    if n: seg[-n:] *= np.linspace(1, 0, n)[:, None]
    mix[s:s + len(seg)] += seg * 10 ** (db / 20)

def ramp(t0, t1):
    return np.clip((T - t0) / max(1e-6, t1 - t0), 0, 1)

# music: dry bed in the salon, filtered + echoed in the dream, comic silence on the interruption
m = load('music.wav')[int(6.2 * SR):int(6.2 * SR) + N]
m = np.pad(m, ((0, N - len(m)), (0, 0)))
sos = butter(4, 900, 'low', fs=SR, output='sos')
dreamy = sosfilt(sos, m, axis=0)
d = int(0.27 * SR); echo = dreamy.copy(); echo[d:] += dreamy[:-d] * 0.45; echo[2 * d:] += dreamy[:-2 * d] * 0.2
dw = np.clip(ramp(6.0, 7.6), 0, 1) * (T < 10.4) + (T >= 15.2) * 1.0          # dream weight
on = np.where(T < 10.4, 1.0, 0.0) + np.where(T >= EV['sweet'], 1.0, 0.0) * ramp(EV['sweet'], EV['sweet'] + 0.4)
on *= 1 - ramp(EV['fadeOut'], EV['end'])
bed = (m * (1 - dw)[:, None] + echo * dw[:, None] * 1.4) * on[:, None]
mix += bed * 10 ** (-11 / 20)

for c in (2.4, 4.4):
    place('whoosh-short-mid-01.wav', c - 0.12, -15)
# dive into her head
place('whoosh-long-low-01.wav', 6.0, -7)
place('riser_hit.wav', 7.6, -8, align='peak')
place('boom-dramatic-reveal-01.wav', 7.6, -12, align='peak')
place('typewriter-typing-loop-01.wav', EV['typing'][0], -9, dur=EV['typing'][1] - EV['typing'][0], fo=0.15)
# hard cut back: the record stops
place('slap_hard.wav', 10.4, -8, src=0.03, dur=0.35)
place('swish.wav', 10.32, -9)
# Skout: the slipper
place('swish.wav', EV['slipper'] - 0.1, -3)
place('boom-wood-thud-01.wav', EV['slipper'] + 0.12, -5, align='peak')
place('slap_hard.wav', EV['slipper'] + 0.12, -10, src=0.03, dur=0.3)
# back to the dream
place('whoosh-long-mid-01.wav', 15.0, -9)
place('boom-dramatic-reveal-01.wav', 15.2, -16, align='peak')

mix *= 0.89 / max(1e-9, np.abs(mix).max())
wavfile.write(OUT, SR, (mix * 32767).astype(np.int16))
print('wrote', OUT)
