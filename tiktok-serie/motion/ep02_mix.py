#!/usr/bin/env python3
"""Sound for episode 02 (complete): the real courthouse footage, recorded voices (assets/voices/ep02), music bed,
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
for L in EV['lines'] + EV['voice']:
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
def footage(src0, dur, extra=''):
    af = 'highpass=f=90,acompressor=threshold=-30dB:ratio=3:attack=5:release=120,loudnorm=I=-18:TP=-2' + extra
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-ss', str(src0), '-t', str(dur), '-i', os.path.join(ASSETS, 'ref_gifle_CLPRESS.mp4'),
                          '-af', af, '-f', 's16le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).reshape(-1, 2) / 32768.0
clip = footage(CL['src0'], CL['frames'] / CL['fps'])
clipbus = np.zeros((N, 2)); n = min(len(clip), N); clipbus[:n] = clip[:n]
pa, pb = CL['pull']
phone = sosfilt(butter(2, [500, 3500], 'band', fs=SR, output='sos'), clipbus, axis=0) * 1.6   # heard through the phone speaker
cw = ramp(pa, pb)
clipbus = clipbus * (1 - cw)[:, None] + phone * (cw * (1 - 0.6 * vact))[:, None] * 0.6
clipbus *= (1 - ramp(9.6, 10.0))[:, None]
mix += clipbus * 0.85
place('boom-cinematic-impact-01.wav', 0.0, -14, align='peak')   # cold open hit

# ---- music: the 20 s bed looped with crossfades, shaped per section ----
m = load('music.wav'); L0 = len(m); xf = int(1.0 * SR)
bed = np.zeros((N, 2)); pos = int(6.9 * SR); src = int(6.2 * SR)
while pos < N:
    seg = m[src:].copy(); src = 0
    seg[:xf] *= np.linspace(0, 1, xf)[:, None] if pos > int(6.9 * SR) else 1
    seg[-xf:] *= np.linspace(1, 0, xf)[:, None]
    e = min(N, pos + len(seg)); bed[pos:e] += seg[: e - pos]; pos += len(seg) - xf
dreamy = sosfilt(butter(4, 900, 'low', fs=SR, output='sos'), bed, axis=0)
d = int(0.27 * SR); echo = dreamy.copy(); echo[d:] += dreamy[:-d] * 0.45; echo[2 * d:] += dreamy[:-2 * d] * 0.2
dw = np.clip(ramp(16.1, 17.7) * (T < 41.7) + ramp(48.2, 48.9) * (T < 73.7) + ramp(89.2, 89.8) * (T < 99.2), 0, 1)
on = (ramp(6.9, 7.4) * (T < 41.7) + ramp(47.6, 48.2) * (T < 73.7) + 0.5 * ramp(78.3, 78.8) * (T < 89.4) + ramp(89.4, 90.0)) * (1 - ramp(EV['fadeOut'], EV['end']))
on *= 1 - 0.45 * band(37.1, 41.7, 0.3)   # make room for the real train
duck = 1 - 0.55 * vact
bedmix = (bed * (1 - dw)[:, None] + echo * dw[:, None] * 1.4) * (on * duck)[:, None]
mix += bedmix * 10 ** (-9 / 20)

def real(name, t, db, src=0.0, dur=None, fi=0.2, fo=0.4, lp=None, norm=None):
    x = load('real/' + name)[int(src * SR):]
    if dur: x = x[:int(dur * SR)]
    if norm is not None: x = x * (10 ** (norm / 20) / max(1e-9, np.sqrt((x ** 2).mean())))   # to a fixed RMS before gain
    if lp: x = sosfilt(butter(2, lp, 'low', fs=SR, output='sos'), x, axis=0)
    put(mix, x, t, db, fo=fo, fi=fi)

# ---- salon cuts ----
for c in (10.0, 12.3, 14.2, 80.0, 83.4, 84.8):
    place('whoosh-short-mid-01.wav', c - 0.12, -16)
place('whoosh-med-mid-01.wav', 6.75, -12)   # the footage shrinks into the phone
place('whoosh-long-low-01.wav', 16.1, -7); place('riser_hit.wav', 17.7, -9, align='peak')   # dive into her head → 1999

# ---- 1999, the paper diorama (visit A) ----
M0 = EV['map0']
real('wind.mp3', M0 - 0.4, -6, src=1.4, dur=2.2, fi=0.3, fo=0.8)                 # falling through the clouds
place('stamp.wav', M0 + 0.8, -4, align='peak'); place('boom-rock-impact-01.wav', M0 + 0.8, -9, align='peak')   # 1999 slams
place('whoosh-med-mid-01.wav', M0 + 3.15, -12)                                    # 1999 flies off
place('highlighter.wav', M0 + 3.4, -14); place('whoosh-long-mid-01.wav', M0 + 3.4, -20)   # the dream line
place('boom-metal-impact-01.wav', M0 + 8.3, -10, align='peak'); place('boom-wood-thud-01.wav', M0 + 8.3, -6, align='peak')  # Niger rises
real('wind.mp3', M0 + 8.6, -14, src=6.2, dur=2.0, fi=0.3, fo=0.6)               # the prison of sand
for k in range(8): place('whoosh-short-low-01.wav', M0 + 8.9 + k * 0.13, -24)
real('waves.mp3', M0 + 10.6, -9, src=2.6, dur=2.6, fi=0.4, fo=0.8)              # « jusqu'à la mer »
for c in (12.6, 13.5, 14.3): place('boom-wood-thud-01.wav', M0 + c, -14, align='peak'); place('paper_slap_med.wav', M0 + c, -14, align='peak')
for c in (15.35, 15.65, 15.95): place('stamp.wav', M0 + c, -6, align='peak')      # SIGNÉ ×3
real('steam_departure.mp3', M0 + 16.3, -4, src=64.0, dur=2.6, fi=0.3, fo=0.3, lp=3000, norm=-20)  # the little train: real steam chuffs
real('whistle.mp3', M0 + 16.6, -9, dur=1.4, fo=0.3)
for k in range(19): place('typewriter-single-key-01.wav', M0 + 16.4 + k * 0.11, -24)   # sleepers clicking in
real('waves.mp3', M0 + 18.3, -3, src=2.6, dur=1.6, fi=0.05, fo=0.6)              # reaching the Atlantic
place('boom-dramatic-reveal-01.wav', M0 + 18.55, -12, align='peak')
real('wind.mp3', 36.6, -12, src=1.6, dur=0.9, fi=0.05, fo=0.3)                   # whip to the train

# ---- the train in the desert: the real locomotive + whistle ----
real('steam_departure.mp3', 36.95, 0, src=60.0, dur=4.9, fi=0.15, fo=0.4, norm=-18)   # the real « tchiki-tchou » of a steam engine
real('train_desert.mp3', 36.95, -10, src=13.0, dur=4.9, fi=0.3, fo=0.4)                 # a little rail rumble under it
for h in EV['honk']: real('whistle.mp3', h - 0.05, -4, dur=1.5, fi=0.01, fo=0.25)

# ---- back to the salon: the record stops, then the slipper ----
real('record_scratch.wav', 41.6, -8, fi=0.0, fo=0.1)
place('swish.wav', 41.62, -9)
place('swish.wav', EV['slipper'] - 0.1, -3)
place('boom-wood-thud-01.wav', EV['slipper'] + 0.12, -5, align='peak')
place('slap_hard.wav', EV['slipper'] + 0.12, -10, src=0.03, dur=0.3)

# ---- back into the dream: Rocard's office ----
place('whoosh-long-low-01.wav', 48.2, -8); place('riser_hit.wav', 48.9, -11, align='peak')
place('typewriter-typing-loop-01.wav', 49.2, -22, dur=4.4, fo=0.6)
place('whoosh-med-mid-01.wav', 53.55, -10)

# ---- the money that never comes (visit B) ----
B0 = EV['mapB0']
place('stamp.wav', B0 + 2.4, -5, align='peak'); place('boom-punch-01.wav', B0 + 2.4, -10, align='peak')   # DES MILLIARDS
real('cha_ching.wav', B0 + 2.5, -8, fi=0.0, fo=0.5)
real('coins.mp3', B0 + 2.9, -4, fi=0.0, fo=0.3); real('coins.mp3', B0 + 3.5, -9, fi=0.0, fo=0.3)
rev = load('real/coins.mp3')[::-1].copy(); put(mix, rev, B0 + 4.6, -8, fo=0.2, fi=0.1)                  # the coins fly back up
real('sad_trombone.wav', B0 + 4.9, -7, dur=2.2, fi=0.0, fo=0.5)
for k in range(10): place('boom-wood-thud-01.wav', B0 + 5.0 + k * 0.13, -24, align='peak')            # sleepers crumbling
place('stamp.wav', B0 + 6.9, -4, align='peak'); place('boom-metal-impact-01.wav', B0 + 6.9, -9, align='peak')   # 2014
for k in range(24): place('click-switch-01.wav', B0 + 7.4 + k * 0.1, -22)                              # the other line being built
place('paper_slap_med.wav', B0 + 8.0, -12, align='peak')
place('swish.wav', B0 + 10.25, -12); place('boom-wood-thud-01.wav', B0 + 10.7, -3, align='peak'); place('paper_slap_med.wav', B0 + 10.7, -7, align='peak')   # « sans eux »

# ---- both versions, then the years of trials ----
for c in (65.75, 67.15): place('whoosh-short-mid-01.wav', c - 0.1, -10); place('paper_slap_med.wav', c + 0.2, -9, align='peak')
for i, g in enumerate([69.0, 69.45, 69.9, 70.35, 70.8, 71.25, 71.7, 72.15, 72.6, 73.05, 73.5]): real('gavel.mp3', g - 0.01, -6 if i % 2 == 0 else -9, fi=0.0, fo=0.1)
for c in (69.0, 70.35, 71.7, 73.05): place('stamp.wav', c, -9, align='peak')

# ---- « cette conclusion »: the real slap, slowed down, heartbeat; then the verdict ----
slow = footage(CL['src0'] + 36 / 30, 1.05, ',asetrate=24000,aresample=48000,lowpass=f=2500')
put(mix, slow, 73.7, -4, fi=0.05, fo=0.3)
place('horror-heartbeat-pulse-01.wav', 73.7, -6)
place('boom-cinematic-impact-01.wav', 74.54, -8, align='peak')
place('stamp.wav', 76.05, -5, align='peak'); place('boom-dramatic-reveal-01.wav', 76.05, -7, align='peak')
real('record_scratch.wav', 78.2, -9, fi=0.0, fo=0.1)                           # « Et la gifle, alors ? »
place('swish.wav', 85.0, -8)                                                    # the slipper goes up

# ---- Nanna's last word, in front of the real footage (slowed, far away) ----
place('whoosh-long-mid-01.wav', 89.1, -12)
amb = footage(CL['src0'] + 105 / 30, 3.4, ',asetrate=36000,aresample=48000,lowpass=f=1200,aecho=0.8:0.7:120:0.35')
put(mix, amb, 89.4, -16, fi=1.0, fo=2.5)
place('boom-cinematic-impact-01.wav', 99.2, -12, align='peak')                   # end card
place('paper_slap_med.wav', 99.2 + 0.9, -16, align='peak'); place('stamp.wav', 99.2 + 1.7, -12, align='peak')

mix *= 0.89 / max(1e-9, np.abs(mix).max())
wavfile.write(OUT, SR, (mix * 32767).astype(np.int16))
print('wrote', OUT)
