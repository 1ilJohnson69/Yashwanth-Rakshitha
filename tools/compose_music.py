# An original, gentle wedding piece for the invitation, synthesised from scratch (no samples, no recordings):
# a tanpura drone, a bansuri-style flute in Raga Mohanam (S R2 G3 P D2, an auspicious raga), a soft mridangam
# pulse under the theme, and temple bells. About 1 3/4 minutes; it fades in and out so it loops cleanly.
# Run from the repository root: python3 tools/compose_music.py WORK.wav   (writes assets/music/mangalam.m4a)
import numpy as np, subprocess, os
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
rng = np.random.default_rng(7)
SA = 293.66                                         # Sa = D4
RATIO = {'D.': 5/6, 'P.': 3/4, 'S': 1, 'R': 9/8, 'G': 5/4, 'P': 3/2, 'D': 5/3, "S'": 2, "R'": 9/4, "G'": 5/2}
BEAT = 60 / 70                                      # 70 beats a minute

def secs(n): return int(n * SR)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)

# ---------------------------------------------------------------- the melody
# (note, beats); '-' is a rest. Alap phrases are slower and freer; the theme sits on the mridangam's pulse.
alap = [('S', 2), ('R', 1), ('G', 3), ('R', 1), ('S', 3), ('-', 1.5),
        ('G', 1), ('P', 2), ('D', 2), ('P', 1), ('G', 2), ('R', 1), ('S', 3), ('-', 1.5),
        ('P', 1), ('D', 1), ("S'", 3), ('D', 1), ('P', 2), ('G', 1), ('P', 1), ('G', 1), ('R', 1), ('S', 4), ('-', 2)]
theme = [('G', 1), ('G', .5), ('R', .5), ('S', 1), ('R', 1),
         ('G', 1), ('P', 1), ('G', 1), ('R', 1),
         ('G', 1), ('P', .5), ('D', .5), ('P', 1), ('G', 1),
         ('R', 2), ('S', 2),
         ('P', 1), ('D', .5), ("S'", .5), ("S'", 1), ('D', 1),
         ('P', 1), ('D', 1), ('P', 1), ('G', 1),
         ('G', .5), ('P', .5), ('D', 1), ('P', .5), ('G', .5), ('R', 1),
         ('S', 4)]
theme2 = theme[:-1] + [('G', 1), ('R', 1), ('S', 2)]
ending = [('-', 1), ('G', 2), ('P', 1), ('D', 2), ('P', 1), ('G', 1), ('R', 1), ('S', 6), ('-', 3)]

INTRO = 6.0
mel = [('-', INTRO / BEAT)] + alap + theme + theme2 + ending
total_beats = sum(b for _, b in mel)
DUR = total_beats * BEAT + 3.0
N = secs(DUR)
theme_start = (INTRO / BEAT + sum(b for _, b in alap)) * BEAT
theme_end = theme_start + (sum(b for _, b in theme) + sum(b for _, b in theme2)) * BEAT

# ---------------------------------------------------------------- flute (bansuri-like)
f = np.zeros(N); amp = np.zeros(N)
t0 = 0.0; prev = None
for note, beats in mel:
    d = beats * BEAT; a, b = secs(t0), secs(t0 + d)
    if note != '-':
        fr = SA * RATIO[note]
        fprev = fr if prev is None else SA * RATIO[prev]
        n = b - a; tt = np.arange(n) / SR
        glide = 0.12 if beats >= 2 else 0.06                          # a little meend into longer notes
        s = np.clip(tt / glide, 0, 1); s = s * s * (3 - 2 * s)
        fn = fprev + (fr - fprev) * s
        vib = np.clip((tt - 0.32) / 0.4, 0, 1) * 0.0055 * np.sin(2 * np.pi * 5.1 * tt + rng.uniform(0, 6))
        f[a:b] = fn * (1 + vib)
        atk = 1 - np.exp(-tt / (0.05 if prev is None else 0.02))
        env = atk * (0.88 + 0.12 * np.exp(-tt / 0.6)) * (1 - 0.1 * np.clip(tt / d, 0, 1))
        rel = np.clip((d - tt) / 0.1, 0, 1) if True else 1
        if prev is not None: env = np.maximum(env, 0.82 * np.clip(1 - tt / 0.03, 0, 1))   # slurred: no gap
        amp[a:b] = env * rel
        prev = note
    else:
        prev = None
    t0 += d
f[f == 0] = SA
amp = lp(amp, 30)
ph = 2 * np.pi * np.cumsum(f) / SR
flute = np.sin(ph) + 0.30 * np.sin(2 * ph + 0.3) + 0.10 * np.sin(3 * ph + 0.9) + 0.04 * np.sin(4 * ph)
breath = bp(rng.standard_normal(N), 900, 3200) * 0.045                    # a soft breath, not a hiss
flute = lp((flute + breath) * amp, 6500)

# ---------------------------------------------------------------- tanpura: Pa, Sa, Sa, low Sa, over and over
def pluck(fr, length=5.0):
    n = secs(length); tt = np.arange(n) / SR; y = np.zeros(n)
    for k in range(1, 28):
        fk = fr * k * (1 + 0.00003 * k * k)
        if fk > 9000: break
        a = (1 / k ** 0.85) * (1.25 if 6 <= k <= 15 else 1.0)
        T = 4.2 / (1 + 0.06 * k)
        bloom = 1.0 if k < 5 else (0.55 + 0.45 * np.sin(np.pi * np.clip(tt / 1.8, 0, 1)))   # the jawari shimmer
        y += a * (1 - np.exp(-tt / 0.003)) * np.exp(-tt / T) * bloom * np.sin(2 * np.pi * fk * tt + rng.uniform(0, 6))
    return y
tan_l = np.zeros(N + secs(6)); tan_r = np.zeros(N + secs(6))
strings = [(SA / 2 * 3 / 4, -0.3), (SA / 2, 0.2), (SA / 2, 0.25), (SA / 4, -0.15)]   # P. , S , S , low S
cache = {}
t = 0.2; i = 0
while t < DUR:
    fr, pan = strings[i % 4]
    if fr not in cache: cache[fr] = pluck(fr)
    y = cache[fr] * rng.uniform(0.85, 1.0); a = secs(t)
    tan_l[a:a + len(y)] += y * (1 - pan) / 2; tan_r[a:a + len(y)] += y * (1 + pan) / 2
    t += 1.12 + rng.uniform(-0.03, 0.03); i += 1
tan_l, tan_r = lp(tan_l[:N], 5000), lp(tan_r[:N], 5000)

# ---------------------------------------------------------------- mridangam, soft, under the theme only
def stroke(kind, vel):
    n = secs(0.6); tt = np.arange(n) / SR
    if kind == 'dhi':      # ringing, tuned to Sa
        fr = SA / 2 * (1 - 0.03 * np.clip(tt / 0.25, 0, 1))
        y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt / 0.32) + 0.4 * np.sin(4 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt / 0.12)
    elif kind == 'tha':    # dry slap
        y = hp(rng.standard_normal(n), 900) * np.exp(-tt / 0.03) * 0.5 + np.sin(2 * np.pi * 180 * tt) * np.exp(-tt / 0.06)
    else:                  # thom: the low bass
        fr = 78 * (1 - 0.25 * np.clip(tt / 0.2, 0, 1))
        y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt / 0.28)
    return y * vel
pattern = [('thom', .9), None, ('dhi', .7), ('tha', .5), ('dhi', .8), None, ('tha', .45), ('dhi', .6)]   # 8 half-beats a bar
perc = np.zeros(N + secs(1))
t = theme_start; step = 0
while t < theme_end - 0.01:
    hit = pattern[step % 8]
    fade = min(1, (t - theme_start) / (4 * BEAT), (theme_end - t) / (2 * BEAT))
    if hit:
        y = stroke(*hit) * fade * rng.uniform(0.88, 1.0); a = secs(t + rng.uniform(-0.006, 0.006))
        perc[a:a + len(y)] += y
    t += BEAT / 2; step += 1
perc = lp(perc[:N], 7000)

# ---------------------------------------------------------------- temple bells
def bell(fr, length=5.0):
    n = secs(length); tt = np.arange(n) / SR
    parts = [(1, 1, 3.6), (2.0, .5, 2.4), (2.76, .45, 1.9), (4.07, .25, 1.1), (5.4, .15, .7)]
    return sum(a * np.exp(-tt / T) * np.sin(2 * np.pi * fr * r * tt) for r, a, T in parts) * (1 - np.exp(-tt / 0.002))
bells = np.zeros(N + secs(6))
for t, fr, v in [(1.4, SA * 2, .8), (theme_start - 0.2, SA * 2, .6), (theme_start + 0.6, SA * 3, .35), (DUR - 9.5, SA * 2, .7)]:
    y = bell(fr) * v; a = secs(t); bells[a:a + len(y)] += y
bells = bells[:N]

# ---------------------------------------------------------------- mix, a little room, and mastering
L = 0.34 * tan_l + 0.50 * flute * 0.98 + 0.30 * perc * 0.85 + 0.16 * bells * 0.7
R = 0.34 * tan_r + 0.50 * flute * 1.00 + 0.30 * perc * 1.00 + 0.16 * bells * 1.0
ir_n = secs(2.4); it = np.arange(ir_n) / SR
irL = lp(rng.standard_normal(ir_n), 4500) * np.exp(-it / 0.55); irR = lp(rng.standard_normal(ir_n), 4500) * np.exp(-it / 0.55)
irL[:secs(0.012)] = 0; irR[:secs(0.017)] = 0
irL /= np.sqrt((irL ** 2).sum()); irR /= np.sqrt((irR ** 2).sum())
wetL = fftconvolve(L, irL)[:N]; wetR = fftconvolve(R, irR)[:N]
L, R = 0.78 * L + 0.32 * wetL, 0.78 * R + 0.32 * wetR
tt = np.arange(N) / SR
fade = np.clip(tt / 2.5, 0, 1) * np.clip((DUR - tt) / 4.0, 0, 1)
L, R = L * fade, R * fade
st = np.stack([L, R], 1)
rms = np.sqrt((st ** 2).mean()); st *= 10 ** (-21 / 20) / rms                 # quiet, for the background
peak = np.abs(st).max()
if peak > 0.89: st *= 0.89 / peak
print(f'{DUR:.1f}s, peak {20 * np.log10(np.abs(st).max()):.1f} dBFS, rms {20 * np.log10(np.sqrt((st ** 2).mean())):.1f} dBFS')

os.makedirs('assets/music', exist_ok=True)
import sys; wav = sys.argv[1] if len(sys.argv) > 1 else 'mangalam.wav'   # a working file, outside the site
import wave
with wave.open(wav, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(st, -1, 1) * 32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', 'assets/music/mangalam.m4a'], check=True)
print('wrote assets/music/mangalam.m4a', os.path.getsize('assets/music/mangalam.m4a') // 1024, 'KB')
