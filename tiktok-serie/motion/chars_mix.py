#!/usr/bin/env python3
"""Sound for the character prototype (no voices yet: the captions mark where the lines go).
usage: python3 chars_mix.py out.wav [assets_dir]"""
import json, os, sys
import numpy as np
import scipy.io.wavfile as wavfile
from scipy.signal import resample_poly

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
ASSETS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'assets')
EV = json.load(open(os.path.join(HERE, 'chars-events.json')))
N = int(EV['end'] * SR)
mix = np.zeros((N, 2))

def load(name):
    sr, x = wavfile.read(os.path.join(ASSETS, name))
    x = x / (2147483648.0 if x.dtype == np.int32 else 32768.0)
    if x.ndim == 1: x = np.stack([x, x], 1)
    return resample_poly(x, SR, sr, axis=0) if sr != SR else x

def place(name, t, db=0.0, src=0.0, dur=None, fo=0.02):
    x = load(name); a = int(src * SR); b = len(x) if dur is None else a + int(dur * SR)
    seg = x[a:b].copy(); s = int(t * SR); seg = seg[: max(0, N - s)]
    n = min(len(seg), int(fo * SR))
    if n: seg[-n:] *= np.linspace(1, 0, n)[:, None]
    mix[s:s + len(seg)] += seg * 10 ** (db / 20)

m = load('music.wav')[int(6.2 * SR):int(6.2 * SR) + N]          # the detective groove, as a bed
env = np.ones(len(m)); env[-int(0.4 * SR):] = np.linspace(1, 0, int(0.4 * SR))
mix[:len(m)] += m * env[:, None] * 10 ** (-9 / 20)
for c in EV['shots'][1:]:
    place('whoosh-short-mid-01.wav', c - 0.1, -12)
place('whoosh-med-low-01.wav', 0.2, -10)
place('swish.wav', EV['kiwiStop'] - 0.45, -6)
place('boom-wood-thud-01.wav', EV['kiwiStop'], -8)
place('click-switch-01.wav', EV['penGrab'][1], -2)
place('click-switch-01.wav', EV['penGrab'][1] + 0.12, -4)
place('click-switch-01.wav', EV['lidOpen'][0], -6)
place('stamp.wav', EV['lidClose'], 0, src=0.0, dur=0.6)
place('boom-wood-thud-01.wav', EV['lidClose'], -2)
place('slap_hard.wav', EV['facepalm'] + 0.15, -9, src=0.03, dur=0.4)
place('typewriter-single-key-01.wav', EV['shots'][0] + 0.9, -10)
for s in EV['shots'][1:]:
    place('typewriter-single-key-01.wav', s + 0.15, -10)
mix *= 0.89 / max(1e-9, np.abs(mix).max())
wavfile.write(OUT, SR, (mix * 32767).astype(np.int16))
print('wrote', OUT)
