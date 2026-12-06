"""Music + sound design for the demo, driven by the same events.json as the picture.
Deterministic: fixed seeds. Output: mix.wav (48 kHz, stereo, 24-bit via float32 -> int).
Usage: python3 audio.py [out.wav]
"""
import json, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 48000
EV = json.load(open(__file__.rsplit('/', 1)[0] + '/events.json'))
DUR = EV['end']
N = int(DUR * SR)
BEAT = 60 / EV['bpm']
rng = np.random.default_rng(7)

music = np.zeros((N, 2))
sfx = np.zeros((N, 2))
verb_send = np.zeros((N, 2))


def t_axis(d):
    return np.arange(int(d * SR)) / SR


def add(buf, t0, sig, gain=1.0, pan=0.0, send=0.0):
    i = int(round(t0 * SR))
    if i >= N or len(sig) == 0:
        return
    if i < 0:
        sig = sig[-i:]; i = 0
    j = min(N, i + len(sig))
    s = sig[: j - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:j, 0] += s * l * 1.414
    buf[i:j, 1] += s * r * 1.414
    if send:
        verb_send[i:j, 0] += s * l * send
        verb_send[i:j, 1] += s * r * send


def filt(x, kind, f, order=2):
    if kind == 'bp':
        sos = butter(order, [f[0] / (SR / 2), f[1] / (SR / 2)], 'bandpass', output='sos')
    else:
        sos = butter(order, f / (SR / 2), kind, output='sos')
    return sosfilt(sos, x)


def env_adsr(n, a=0.005, d=0.1, s=0.0, r=0.05, sustain_len=None):
    t = np.arange(n) / SR
    e = np.zeros(n)
    ai = int(a * SR); di = int(d * SR)
    e[:ai] = np.linspace(0, 1, ai, endpoint=False) if ai else []
    seg = e[ai:ai + di]
    e[ai:ai + di] = 1 + (s - 1) * np.linspace(0, 1, len(seg))
    e[ai + di:] = s
    if r and n > int(r * SR):
        e[-int(r * SR):] *= np.linspace(1, 0, int(r * SR))
    return e


def midi(m):
    return 440 * 2 ** ((m - 69) / 12)


# ---------------- instruments ----------------
def pluck(f, d=0.9, bright=0.5):
    """Karplus-Strong pizzicato."""
    n = int(d * SR)
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    buf = filt(np.concatenate([buf, np.zeros(1)]), 'low', 2000 + 6000 * bright)[:p]
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out * np.exp(-np.arange(n) / SR * 3.5)


def pad(freqs, d, cutoff=900, detune=0.004):
    t = t_axis(d)
    s = np.zeros_like(t)
    for f in freqs:
        for dd in (-detune, 0, detune):
            ph = rng.uniform(0, 1)
            s += 2 * ((t * f * (1 + dd) + ph) % 1) - 1
    s = filt(s / (len(freqs) * 3), 'low', cutoff, 2)
    a = min(0.8, d / 3)
    e = np.minimum(1, t / a) * np.minimum(1, (d - t) / a)
    return s * e


def bass_note(f, d):
    t = t_axis(d)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sign(np.sin(2 * np.pi * f * t))
    s = filt(s, 'low', 420)
    return s * np.exp(-t * 6) * np.minimum(1, t / 0.004)


def kick(gain=1.0):
    t = t_axis(0.45)
    f = 48 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 7.5)
    s += filt(rng.normal(0, 1, len(t)), 'high', 3000) * np.exp(-t * 120) * 0.15
    return np.tanh(s * 1.6) * gain


def hat(d=0.05, bright=7000):
    t = t_axis(d)
    return filt(rng.normal(0, 1, len(t)), 'high', bright) * np.exp(-t * 70)


def rim():
    t = t_axis(0.12)
    s = filt(rng.normal(0, 1, len(t)), 'bp', (1500, 4200)) * np.exp(-t * 60)
    s += np.sin(2 * np.pi * 820 * t) * np.exp(-t * 45) * 0.5
    return s


def snare(gain=1.0):
    t = t_axis(0.25)
    s = filt(rng.normal(0, 1, len(t)), 'bp', (1200, 7000)) * np.exp(-t * 22)
    s += np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.6
    return s * gain


def noise_swell(d, f0, f1, curve=2.0):
    t = t_axis(d)
    x = rng.normal(0, 1, len(t))
    out = np.zeros_like(t)
    seg = 2048
    for k in range(0, len(t), seg):
        u = k / len(t)
        fc = f0 + (f1 - f0) * u ** curve
        out[k:k + seg] = filt(x[k:k + seg], 'bp', (max(60, fc * 0.6), min(20000, fc * 1.4)))
    return out * (t / d) ** curve


def stab(freqs, d=1.6):
    t = t_axis(d)
    s = np.zeros_like(t)
    for f in freqs:
        for dd in (-0.006, 0, 0.007):
            s += 2 * ((t * f * (1 + dd)) % 1) - 1
    s = filt(s / (3 * len(freqs)), 'low', 2600)
    return s * np.exp(-t * 2.2) * np.minimum(1, t / 0.003)


def boom(d=2.2):
    t = t_axis(d)
    f = 32 + 70 * np.exp(-t * 9)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    return np.tanh(s * 2.0)


# ---------------- SFX ----------------
def paper_whoosh(d):
    t = t_axis(d)
    x = filt(rng.normal(0, 1, len(t)), 'bp', (500, 5000))
    flutter = 0.6 + 0.4 * np.sin(2 * np.pi * 11 * t + rng.uniform(0, 6))
    return x * np.sin(np.pi * t / d) ** 2 * flutter


def paper_slap():
    t = t_axis(0.3)
    s = filt(rng.normal(0, 1, len(t)), 'bp', (300, 6000)) * np.exp(-t * 40)
    s += np.sin(2 * np.pi * 95 * t) * np.exp(-t * 35) * 0.7
    return s


def marker(d):
    t = t_axis(d)
    x = rng.normal(0, 1, len(t))
    fc = 3200 + 900 * np.sin(2 * np.pi * 5 * t)
    s = filt(x, 'bp', (2400, 5200)) * (0.7 + 0.3 * np.sin(2 * np.pi * 37 * t))
    s += filt(x, 'bp', (700, 1400)) * 0.35
    e = np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.03)
    return s * e


def click():
    t = t_axis(0.06)
    return filt(rng.normal(0, 1, len(t)), 'bp', (1800, 9000)) * np.exp(-t * 300) + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 250) * 0.5


def type_key(bright=1.0):
    t = t_axis(0.09)
    s = filt(rng.normal(0, 1, len(t)), 'bp', (900, 6500)) * np.exp(-t * 110) * bright
    s += np.sin(2 * np.pi * (300 + rng.uniform(-40, 40)) * t) * np.exp(-t * 80) * 0.5
    return s


def bell():
    t = t_axis(1.4)
    s = sum(np.sin(2 * np.pi * f * t) * a for f, a in [(2093, 1), (2093 * 2.76, 0.4), (2093 * 5.4, 0.2)])
    return s * np.exp(-t * 3.2) * 0.5


def type_clack():
    t = t_axis(0.18)
    s = filt(rng.normal(0, 1, len(t)), 'bp', (1400, 5000)) * np.exp(-t * 70)
    s += np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 55) * 0.35
    s += np.sin(2 * np.pi * 140 * t) * np.exp(-t * 40) * 0.8
    return s


def scribble(d):
    t = t_axis(d)
    x = rng.normal(0, 1, len(t))
    am = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 6.5 * t))
    s = filt(x, 'bp', (1500, 4500)) * am * (0.8 + 0.2 * np.sin(2 * np.pi * 45 * t))
    return s * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.05)


def glass_slide(d):
    t = t_axis(d)
    s = filt(rng.normal(0, 1, len(t)), 'bp', (2500, 9000)) * np.sin(np.pi * t / d) ** 2
    s += np.sin(2 * np.pi * 3100 * t) * np.exp(-t * 8) * 0.04
    return s


def stamp_hit():
    t = t_axis(1.0)
    s = np.sin(2 * np.pi * np.cumsum(55 + 90 * np.exp(-t * 30)) / SR) * np.exp(-t * 6) * 1.2
    s += filt(rng.normal(0, 1, len(t)), 'bp', (200, 2500)) * np.exp(-t * 35) * 0.8  # wood knock
    s += filt(rng.normal(0, 1, len(t)), 'bp', (600, 1600)) * np.exp(-((t - 0.05) ** 2) / 0.001) * 0.3  # ink squish
    return np.tanh(s * 1.4)


def hum(d):
    t = t_axis(d)
    s = sum(np.sin(2 * np.pi * 50 * k * t) / k for k in (1, 2, 3, 4))
    return s * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.05)


# ================= MUSIC =================
Dm = [midi(50), midi(57), midi(62), midi(65)]  # D3 A3 D4 F4
motif = [62, 65, 69, 67, 65, 64, 62, 57]  # D4 F4 A4 G4 F4 E4 D4 A3
# A: 0–3 drone + pizz motif in 8ths
add(music, 0, pad([midi(38), midi(45), midi(53)], 3.1, cutoff=600), 0.4, send=0.3)
# hook impact on frame 0
add(music, 0.0, boom(1.6), 0.7)
add(music, 0.0, stab([midi(50), midi(57), midi(62), midi(65)], 1.6), 0.4, send=0.6)
add(sfx, 0.0, paper_slap(), 0.5, send=0.3)
for k in range(12):
    add(music, k * BEAT / 2, pluck(midi(motif[k % 8]), 0.8, 0.5), 0.5, pan=-0.3 + 0.6 * (k % 2), send=0.35)
add(music, 1.9, noise_swell(1.1, 300, 9000, 2.2), 0.22, send=0.4)
# B: 3–7 groove
for b in np.arange(3.0, 7.0, BEAT):
    add(music, b, kick(), 0.75)
for b in np.arange(3.0, 7.0, BEAT / 4):
    add(music, b, hat(0.04), 0.07 if (round(b / (BEAT / 4)) % 2) else 0.11, pan=0.35)
for b in np.arange(3.25, 7.0, BEAT):
    add(music, b, rim(), 0.18, pan=-0.2, send=0.25)
bass_seq = [38, 38, 41, 38, 36, 36, 33, 36]
for k, b in enumerate(np.arange(3.0, 7.0, BEAT / 2)):
    add(music, b, bass_note(midi(bass_seq[k % 8]), 0.26), 0.55)
for k, b in enumerate(np.arange(3.0, 6.75, BEAT / 2)):
    if k % 2 == 0:
        add(music, b, pluck(midi(motif[k % 8] + 12), 0.6, 0.6), 0.16, pan=0.4, send=0.4)
add(music, 3.0, pad(Dm, 4.0, cutoff=1100), 0.3, send=0.3)
add(music, 6.5, snare(0.5), 0.35, send=0.3)
add(music, 6.75, snare(0.7), 0.4, send=0.3)
# C: 7–10.5 tension (sub + cluster + clock)
add(music, 7.0, pad([midi(26), midi(38)], 3.6, cutoff=180), 0.55)
add(music, 7.2, pad([midi(62), midi(63), midi(69)], 3.3, cutoff=1500, detune=0.008), 0.16, send=0.5)
for k, b in enumerate(np.arange(7.5, 10.5, BEAT)):
    add(music, b, rim() * (0.6 if k % 2 else 1.0), 0.09, pan=0.5 if k % 2 else -0.5, send=0.6)
for k, b in enumerate(np.arange(9.0, 10.5, BEAT / 2)):
    add(music, b, pluck(midi([74, 77, 81, 80, 77, 76][k % 6]), 0.7, 0.3), 0.1, pan=0.2, send=0.6)
rev = noise_swell(0.6, 400, 7000, 2.5)
add(music, 9.9, rev, 0.25, send=0.3)
# D: 10.5–13 build to the "?"
for b in np.arange(10.5, 12.0, BEAT / 2):
    add(music, b, kick(0.8), 0.6)
for k, b in enumerate(np.arange(10.5, 12.0, BEAT / 4)):
    add(music, b, bass_note(midi(38), 0.12), 0.45)
for k, b in enumerate(np.arange(11.0, 12.0, BEAT / 8)):
    add(music, b, snare(0.3 + 0.7 * (b - 11.0)), 0.22, pan=(k % 2 - 0.5) * 0.3, send=0.2)
add(music, 11.0, noise_swell(1.0, 500, 12000, 2.0), 0.25, send=0.3)
add(music, 12.0, boom(1.2), 1.0)
add(music, 12.0, stab([midi(50), midi(57), midi(62), midi(65), midi(69)], 1.2), 0.55, send=0.6)
add(music, 12.0, filt(rng.normal(0, 1, int(1.0 * SR)), 'high', 4000) * np.exp(-t_axis(1.0) * 3), 0.18, send=0.5)
# E: verdict
add(music, 14.0, pad([midi(50), midi(57), midi(65), midi(69)], 2.0, cutoff=800), 0.45, send=0.4)
for k, b in enumerate(np.arange(14.0, 15.75, BEAT / 2)):
    add(music, b, pluck(midi(motif[k % 8]), 0.7, 0.35), 0.18, pan=-0.3 + 0.6 * (k % 2), send=0.45)
add(music, 15.4, noise_swell(0.55, 300, 6000, 2.4), 0.2)
for b in np.arange(16.0, 18.0, BEAT):
    add(music, b, kick(), 0.7)
for b in np.arange(16.0, 18.0, BEAT / 4):
    add(music, b, hat(0.04), 0.08, pan=0.35)
for k, b in enumerate(np.arange(16.0, 18.0, BEAT / 2)):
    add(music, b, bass_note(midi(bass_seq[k % 8]), 0.26), 0.5)
add(music, 16.0, stab([midi(50), midi(57), midi(62), midi(65)], 1.4), 0.38, send=0.5)
for k, b in enumerate(np.arange(16.5, 18.0, BEAT / 2)):
    add(music, b, pluck(midi(motif[k % 8] + 12), 0.6, 0.5), 0.14, pan=0.4, send=0.4)
# final chord: D minor add9, arpeggiated then held
fin = [50, 57, 62, 64, 65, 69]
for k, m in enumerate(fin):
    add(music, 18.0 + k * 0.045, pluck(midi(m), 1.0, 0.5), 0.2, pan=-0.5 + k * 0.2, send=0.6)
add(music, 18.0, pad([midi(m) for m in fin], 1.0, cutoff=1400), 0.35, send=0.6)
add(music, 18.0, kick(), 0.6)

# ================= SFX =================
for i, tl in enumerate(EV['pages']):
    add(sfx, tl - 0.55, paper_whoosh(0.55), 0.18, pan=(-0.6, 0.6)[i % 2], send=0.15)
    add(sfx, tl, paper_slap(), 0.55, pan=(-0.4, 0.4)[i % 2], send=0.2)
    add(sfx, tl + 0.2, marker(0.35), 0.16, pan=(-0.3, 0.3)[i % 2], send=0.1)
add(sfx, EV['mainHighlight'], marker(0.42), 0.22, send=0.1)
add(sfx, 2.2, paper_whoosh(0.9) * 0.6, 0.2, send=0.3)  # camera rise air
add(sfx, 6.7, paper_whoosh(1.0), 0.14, send=0.3)
# lamp
add(sfx, EV['lamp'], click(), 0.7, send=0.2)
add(sfx, EV['lamp'] + 0.035, click() * 0.6, 0.5, send=0.2)
add(sfx, EV['lamp'] + 0.05, hum(5.9) * 0.02, 1.0)
# lens
l0, l1, l2, l3 = EV['lens']
add(sfx, l0, glass_slide(l1 - l0 + 0.1), 0.18, pan=0.5, send=0.3)
add(sfx, l2, glass_slide(l3 - l2 + 0.1), 0.12, pan=0.6, send=0.3)
# SAUF QUE typewriter
for i in range(9):
    add(sfx, EV['saufQue'][0] + i * 0.07, type_key(), 0.32, pan=-0.2 + 0.05 * i, send=0.3)
# pen circle
c0, c1 = EV['circle']
add(sfx, c0 - 0.03, click() * 0.5, 0.3)
add(sfx, c0, scribble(c1 - c0), 0.3, send=0.15)
# title clacks
for i, tl in enumerate(EV['titleLetters']):
    add(sfx, tl, type_clack(), 0.38 if i < 11 else 0.5, pan=-0.4 + 0.05 * i, send=0.25)
# interstitial typing + bell
lt0, lt1 = EV['later']
nchar = len('… 60 SECONDES PLUS TARD')
for i in range(nchar):
    add(sfx, lt0 + (lt1 - lt0) * i / nchar, type_key(0.8), 0.28, pan=-0.3 + 0.6 * i / nchar, send=0.2)
add(sfx, lt1 + 0.05, bell(), 0.35, send=0.4)
# verdict
add(sfx, EV['strike'][0], marker(EV['strike'][1] - EV['strike'][0]), 0.22, send=0.1)
ty0, ty1 = EV['typed']
for i in range(26):
    add(sfx, ty0 + (ty1 - ty0) * i / 26, type_key(0.7), 0.2, pan=-0.3 + 0.6 * (i % 7) / 7, send=0.2)
s0 = EV['stamp']
add(sfx, s0 - 0.45, paper_whoosh(0.45), 0.3, send=0.2)
add(sfx, s0, stamp_hit(), 0.95, send=0.35)
add(sfx, s0 + 0.15, paper_whoosh(0.35), 0.15, pan=0.5)
so0, so1 = EV['source']
for i in range(22):
    add(sfx, so0 + (so1 - so0) * i / 22, type_key(0.5), 0.13, pan=0.2, send=0.2)

# ---------------- hard cut at 13.0, silence until 14.0 except interstitial sfx ----------------
cut0, cut1 = int(EV['cut'] * SR), int(EV['verdict'] * SR)
fade = int(0.012 * SR)
music[cut0 - fade:cut0] *= np.linspace(1, 0, fade)[:, None]
music[cut0:cut1] = 0
vs_m = verb_send.copy()

# ---------------- reverb ----------------
irn = int(1.3 * SR)
ir_t = np.arange(irn) / SR
ir = np.stack([rng.normal(0, 1, irn), rng.normal(0, 1, irn)], 1) * np.exp(-ir_t * 4.2)[:, None]
ir[:, 0] = filt(ir[:, 0], 'low', 6000); ir[:, 1] = filt(ir[:, 1], 'low', 6000)
ir /= np.sqrt((ir ** 2).sum(0))
wet = np.stack([fftconvolve(verb_send[:, c], ir[:, c])[:N] for c in range(2)], 1)
# the cut must also cut the music reverb tail (keep sfx tail)
wet[cut0:cut1] *= 0.25

mix = music * 0.8 + sfx * 1.0 + wet * 0.55
mix = filt(mix.T, 'high', 28).T
# end fade
ef = int(0.35 * SR)
mix[-ef:] *= np.linspace(1, 0, ef)[:, None] ** 1.5
# soft limiter
peak = np.max(np.abs(mix))
mix = np.tanh(mix / peak * 1.25) / np.tanh(1.25) * 0.89
out = sys.argv[1] if len(sys.argv) > 1 else 'mix.wav'
wavfile.write(out, SR, (mix * 32767).astype(np.int16))
print('wrote', out, f'{DUR}s', 'peak', np.max(np.abs(mix)).round(3))
