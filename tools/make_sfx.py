# The diary cover's sound, synthesised (nothing recorded or downloaded): a soft leather creak as the cover lifts,
# a paper whisper as it swings, a faint low settle as it lands open. Quiet, to sit under the song.
# Run from the repository root: python3 tools/make_sfx.py   ->  assets/music/diary-open.m4a
import numpy as np, subprocess, tempfile, os
import scipy.signal as ss
from scipy.io import wavfile
sr = 44100; dur = 2.6; n = int(sr * dur); t = np.arange(n) / sr
rng = np.random.default_rng(3)

# the creak: stick-slip grains of friction, quickening then easing, rung through the board's resonances
creak = np.zeros(n); tt = 0.04
while tt < 0.78:
    ph = tt / 0.78; rate = 38 + 70 * np.sin(np.pi * ph)
    i = int(tt * sr); L = int(0.005 * sr); amp = np.sin(np.pi * ph) ** 1.4 * rng.uniform(0.5, 1.0)
    creak[i:i + L] += amp * rng.normal(0, 1, L) * np.exp(-np.arange(L) / (0.0011 * sr))
    tt += rng.uniform(0.6, 1.4) / rate
body = sum(g * ss.lfilter(*ss.iirpeak(f, q, fs=sr), creak) for f, q, g in [(180, 6, 1.0), (410, 7, 0.75), (860, 8, 0.45), (1700, 9, 0.22)])

# the whisper: air and paper, swelling as the cover swings away from the first page
b, a = ss.butter(2, [1600 / (sr / 2), 7200 / (sr / 2)], 'band')
hiss = ss.lfilter(b, a, rng.normal(0, 1, n))
env = np.clip((t - 0.45) / 0.5, 0, 1) ** 1.6 * np.exp(-np.clip(t - 1.15, 0, None) / 0.38)
whisper = hiss * env * (0.72 + 0.28 * np.sin(2 * np.pi * 13 * t + 2 * np.sin(2 * np.pi * 2.6 * t)))

# the settle: felt more than heard
thump = np.sin(2 * np.pi * 68 * t) * np.exp(-np.clip(t - 2.1, 0, None) / 0.07) * (t > 2.1) * np.clip((t - 2.1) / 0.01, 0, 1)

mix = body / np.abs(body).max() * 0.55 + whisper / np.abs(whisper).max() * 0.38 + thump * 0.14
mix *= np.clip((dur - t) / 0.25, 0, 1)
mix = mix / np.abs(mix).max() * 10 ** (-20 / 20)          # peaks at -20 dBFS: quiet under the song (-19 LUFS)
tmp = tempfile.mkdtemp(); wav = os.path.join(tmp, 'sfx.wav')
wavfile.write(wav, sr, (mix * 32767).astype(np.int16))
os.makedirs('assets/music', exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '80k', '-ac', '1', '-movflags', '+faststart', 'assets/music/diary-open.m4a'], check=True)
print('diary-open.m4a', os.path.getsize('assets/music/diary-open.m4a') // 1024, 'KB')
