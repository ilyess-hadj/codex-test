#!/usr/bin/env python3
"""Real-sound mix: generated score + library SFX, placed on events.json.

usage: python3 mix.py out.wav [assets_dir]
assets_dir (default ./assets) holds music.wav and the SFX listed in assets/SOURCES.md.
The output is a raw mix; build.sh loudness-normalises it (-14 LUFS, -1 dBTP).
"""
import json, sys, os
import numpy as np
import scipy.io.wavfile as wavfile
from scipy.signal import resample_poly

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else 'mix.wav'
ASSETS = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'assets')
EV = json.load(open(os.path.join(HERE, 'events.json')))
DUR = EV['end']
N = int(DUR * SR)
bus = {'music': np.zeros((N, 2)), 'sfx': np.zeros((N, 2))}

_cache = {}
def load(name):
    if name in _cache:
        return _cache[name]
    sr, x = wavfile.read(os.path.join(ASSETS, name))
    if x.dtype == np.int16: x = x / 32768.0
    elif x.dtype == np.int32: x = x / 2147483648.0
    elif x.dtype == np.uint8: x = (x - 128) / 128.0
    x = x.astype(np.float64)
    if x.ndim == 1: x = np.stack([x, x], 1)
    if sr != SR: x = resample_poly(x, SR, sr, axis=0)
    _cache[name] = x
    return x

def peak_time(x):
    e = np.convolve(np.abs(x).mean(1), np.ones(480) / 480, 'same')
    return np.argmax(e) / SR

def place(name, t, db=0.0, src=0.0, dur=None, align=None, fi=0.003, fo=0.02, pan=0.0, rate=1.0, to='sfx'):
    """Put file `name` (from src, for dur s) so that it starts at t (or its peak lands on t)."""
    x = load(name)
    if rate != 1.0:
        x = resample_poly(x, 100, int(round(100 * rate)), axis=0)
    a = int(src * SR)
    b = len(x) if dur is None else min(len(x), a + int(dur * SR))
    seg = x[a:b].copy()
    if align == 'peak':
        t -= peak_time(seg)
    start = int(round(t * SR))
    if start < 0:
        seg = seg[-start:]; start = 0
    seg = seg[: max(0, N - start)]
    if not len(seg): return
    nfi, nfo = min(len(seg), int(fi * SR)), min(len(seg), int(fo * SR))
    if nfi: seg[:nfi] *= np.linspace(0, 1, nfi)[:, None]
    if nfo: seg[-nfo:] *= np.linspace(1, 0, nfo)[:, None]
    g = 10 ** (db / 20)
    lg, rg = np.cos((pan + 1) * np.pi / 4) * np.sqrt(2), np.sin((pan + 1) * np.pi / 4) * np.sqrt(2)
    bus[to][start:start + len(seg), 0] += seg[:, 0] * g * lg
    bus[to][start:start + len(seg), 1] += seg[:, 1] * g * rg

# ---------------- music ----------------
# the score's downbeat hits sit 0.2 s into the file: shift so they land on 0 / 2 / 6 / 10 / 12 / 14 / 18
off = EV.get('musicOffset', 0.2)
m = load('music.wav')[int(off * SR):]
m = m[:N]
env = np.ones(len(m))
def ramp(t0, t1, v0, v1):
    a, b = int(t0 * SR), int(t1 * SR)
    env[a:b] = np.linspace(v0, v1, b - a)
cut, ver = EV['cut'], EV['verdict']
ramp(cut, cut + 0.03, 1, 0)                     # hard cut to silence for the interstitial
env[int((cut + 0.03) * SR):int((ver - 0.01) * SR)] = 0
ramp(ver - 0.01, ver, 0, 1)
ramp(DUR - 0.35, DUR, 1, 0)
lift = np.ones(len(m))  # bring the quiet press-review bars up
a, b = int(2.9 * SR), int(6.9 * SR)
lift[a:b] = 10 ** (3 / 20)
lift = np.convolve(lift, np.ones(4800) / 4800, 'same')
bus['music'][:len(m)] += m * (env * lift[:len(m)])[:, None] * 10 ** (-1.5 / 20)

# ---------------- hook 0 → 3 s ----------------
place('boom-cinematic-impact-01.wav', 0.0, -2, align='peak')
place('slap_hard.wav', 0.0, -3, src=0.03, dur=1.2)
place('riser_hit.wav', 0.0, -9, src=2.6, dur=2.3, fi=0.25, fo=0.08)      # swell peaks into the 2.0 hit
place('whoosh-short-mid-01.wav', 0.5, -5, align='peak', pan=-0.4)
place('highlighter.wav', EV['hookHighlight'][0] - 0.02, 9, src=0.97, dur=0.32, fo=0.06, pan=0.2)
place('paper_slap_med.wav', 1.0, -6, src=0.03, dur=0.5)
place('whoosh-short-low-01.wav', 1.5, -5, align='peak', pan=0.3)
place('swish.wav', EV['whip'][1] - 0.07, -4, align='peak', pan=0.6)
place('passby.wav', EV['whip'][1] - 0.03, -5, align='peak', src=0.8, dur=1.4)
place('boom-dramatic-reveal-01.wav', 2.0, -1, align='peak')
place('boom-rock-impact-01.wav', 2.0, -5)
place('slap_hard.wav', 2.0, -5, src=2.79, dur=1.0)
place('whoosh-long-low-01.wav', 2.35, -7, align='peak')

# ---------------- press review 3 → 6.6 s ----------------
slaps = [('slap_hard.wav', 0.03), ('paper_slap_med.wav', 2.64), ('slap_hard.wav', 5.52), ('paper_slap_med.wav', 0.03), ('slap_hard.wav', 8.33), ('paper_slap_med.wav', 5.19)]
hl_src = [0.97, 2.01, 3.0, 4.41, 5.77, 7.5, 9.67, 12.0, 14.2, 18.05]  # stroke onsets inside highlighter.wav
# pages raining onto the desk during the crash zoom: soft, overlapping
for i, tl in enumerate(EV['pages']):
    f, s0 = slaps[i % len(slaps)]
    pan = (-0.5, 0.5, -0.3, 0.4, -0.1, 0.2)[i]
    place(f, tl, -9 - (i % 2) * 2, src=s0, dur=0.6, pan=pan)
# montage: one page per cut — slap on the cut, highlighter stroke right after
mc = EV['montage'] + [EV['montageEnd']]
for i in range(len(EV['montage'])):
    a0, d = mc[i], mc[i + 1] - mc[i]
    f, s0 = slaps[i % len(slaps)]
    pan = ((i * 37) % 9 - 4) / 8
    place(f, a0, -1 if d >= 0.25 else -4, src=s0, dur=min(0.5, d + 0.2), pan=pan * 0.5)
    place('boom-wood-thud-01.wav', a0, -10 if d >= 0.25 else -14)
    place('highlighter.wav', a0 + 0.03, 7 if d >= 0.25 else 4, src=hl_src[i] - 0.02, dur=min(0.32, d * 0.85), fo=0.04, pan=pan * 0.4)
place('boom-dramatic-reveal-01.wav', EV['montageEnd'], -6, align='peak')
place('boom-punch-01.wav', EV['partout'][0], -4)
place('boom-wood-thud-01.wav', EV['partout'][1], -2)
place('boom-punch-01.wav', EV['partout'][1], -6)
place('highlighter.wav', EV['mainHighlight'] - 0.02, 6, src=12.0, dur=0.42, fo=0.08)
place('whoosh-med-low-01.wav', EV['partoutOut'] + 0.05, -9, align='peak')

# ---------------- investigation 7 → 10 s ----------------
place('click-switch-01.wav', EV['lamp'], 0)
place('horror-heartbeat-pulse-01.wav', EV['lamp'] + 0.15, -12, fo=0.4)
place('whoosh-med-mid-01.wav', EV['lens'][1] - 0.05, -13, align='peak', pan=0.3)
place('horror-dark-stinger-impact-01.wav', EV['saufQue'][0], -7, align='peak', fo=0.5)
place('whoosh-short-mid-01.wav', EV['lens'][2] + 0.25, -15, align='peak', pan=0.5)
place('pen_circle.wav', EV['circle'][0], 3, src=1.42, dur=0.72, fo=0.08)
place('whoosh-short-low-01.wav', EV['saufQue'][1] + 0.08, -11, align='peak')

# ---------------- title 10.5 → 13 s ----------------
for i, tk in enumerate(EV['titleLetters']):
    place('typewriter-single-key-01.wav', tk, -3 - (i % 3) * 1.5, rate=1 + ((i * 7) % 5 - 2) * 0.03, pan=((i % 5) - 2) * 0.12)
    if i >= 11:
        place('boom-wood-thud-01.wav', tk, -14)
place('boom-dramatic-reveal-01.wav', EV['question'], -2, align='peak')
place('boom-metal-impact-01.wav', EV['question'], -11)

# ---------------- interstitial 13 → 14 s (music silent) ----------------
txt = '… 60 SECONDES PLUS TARD'
l0, l1 = EV['later']
for i, ch in enumerate(txt):
    if ch.strip():
        place('typewriter-single-key-01.wav', l0 + (i + 1) / len(txt) * (l1 - l0) - 0.01, -6 - (i % 2) * 2, rate=1 + ((i * 5) % 3 - 1) * 0.04)

# ---------------- verdict 14 → 19 s ----------------
place('whoosh-long-mid-01.wav', ver, -8, align='peak')
place('boom-rock-impact-01.wav', ver, -4)
place('pen_circle.wav', EV['strike'][0], 1, src=3.05, dur=EV['strike'][1] - EV['strike'][0] + 0.05, fo=0.05)
place('typewriter-typing-loop-01.wav', EV['typed'][0], -9, src=2.0, dur=EV['typed'][1] - EV['typed'][0], fi=0.02, fo=0.05)
place('whoosh-med-low-01.wav', EV['stamp'] - 0.04, -8, align='peak')
place('stamp.wav', EV['stamp'], 1, src=0.0, dur=0.7)
place('boom-wood-thud-01.wav', EV['stamp'], -1)
place('boom-rock-impact-01.wav', EV['stamp'], -7)
place('typewriter-typing-loop-01.wav', EV['source'][0], -14, src=6.0, dur=EV['source'][1] - EV['source'][0], fi=0.02, fo=0.05)
place('whoosh-short-mid-01.wav', EV['sources'] + 0.05, -15, align='peak')

# ---------------- master ----------------
mix = bus['music'] + bus['sfx'] * 10 ** (-1 / 20)
# gentle sidechain: duck the score under the loudest SFX moments
sfx_env = np.convolve(np.abs(bus['sfx']).max(1), np.ones(2400) / 2400, 'same')
duck = 1 / (1 + 1.2 * np.clip(sfx_env - 0.05, 0, None))
mix = bus['music'] * duck[:, None] + bus['sfx'] * 10 ** (-1 / 20)
mix *= 0.9 / max(1e-9, np.abs(mix).max())
wavfile.write(OUT, SR, (mix * 32767).astype(np.int16))
print('wrote', OUT, f'{DUR:.2f}s')
