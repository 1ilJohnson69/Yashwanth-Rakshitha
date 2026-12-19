# The last round of paintings (run from the repository root: python3 tools/prep_final.py SRC_PAINTINGS)
#   - RSVP: the nadaswaram and thavil, its edges dissolving into the paper
#   - Vratham: the kalasam painting toned down (less saturated, a little darker) so it no longer outshines the others
import numpy as np, cv2, sys
from PIL import Image
SRC = sys.argv[1]; P = 'assets/paint'

def noise1d(n, sc, seed):
    g = np.random.default_rng(seed).random(int(n / sc) + 3).astype(np.float32)
    return cv2.resize(g[None, :], (n, 1), interpolation=cv2.INTER_CUBIC)[0]
def ragged(rgb, top, bottom, seed=1):
    h, w, _ = rgb.shape; yy = np.arange(h, dtype=np.float32)[:, None]; al = np.ones((h, w), np.float32); rng = np.random.default_rng(seed)
    for side, d in (('t', top), ('b', bottom)):
        if not d: continue
        n = noise1d(w, 70, seed) * 0.65 + noise1d(w, 22, seed + 5) * 0.35
        edge = d * (0.45 + 0.75 * n); dist = yy if side == 't' else (h - 1 - yy)
        t = np.clip(dist / edge[None, :], 0, 1)
        g = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), 7); g = (g - g.mean()) / g.std()
        t = np.clip(t + g * 0.10 * (t < 1) * (t > 0), 0, 1); al = np.minimum(al, t * t * (3 - 2 * t))
    rim = np.clip(1 - np.abs(al - 0.55) / 0.25, 0, 1) * 0.10
    return np.dstack([np.clip(rgb * (1 - rim[..., None]), 0, 255), al * 255])
def save(arr, path, q=78, aq=60):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA').save(path, quality=q, alpha_quality=aq, method=6)

# 1. RSVP: the nadaswaram and thavil (mangala vaadyam), its edges dissolving into the paper on every side,
#    and a sepia print of it for the reveal (it develops into colour). The photo is passed as a second argument.
mu = cv2.cvtColor(cv2.imread(sys.argv[2]), cv2.COLOR_BGR2RGB)[:, 300:1100]     # a taller crop: the drum, the hands and the pipe (the microphone left out)
mu = cv2.resize(mu, (780, round(mu.shape[0] * 780 / mu.shape[1])), interpolation=cv2.INTER_AREA).astype(np.float32)
bl = cv2.GaussianBlur(mu, (0, 0), 1.1); mu = np.clip(mu * 1.3 - bl * 0.3, 0, 255)  # a little crisper
mh, mw = mu.shape[:2]
yy, xx = np.mgrid[0:mh, 0:mw].astype(np.float32)
blot = cv2.GaussianBlur(np.random.default_rng(31).random((mh, mw)).astype(np.float32), (0, 0), 26); blot = (blot - blot.mean()) / blot.std()
def side(d, depth, seed):
    return np.clip(d / depth + blot * 0.11, 0, 1)
e = np.minimum.reduce([side(xx, mw * 0.09, 1), side(mw - 1 - xx, mw * 0.09, 2), side(yy, mh * 0.12, 3), side(mh - 1 - yy, mh * 0.14, 4)])
corner = np.clip(1 - np.clip(np.hypot((xx / mw - 0.5) / 0.62, (yy / mh - 0.5) / 0.66) - 0.62, 0, 1) * 2.2, 0, 1)   # rounder corners
al = cv2.GaussianBlur((e * e * (3 - 2 * e)) * corner, (0, 0), 2.5)          # a soft, slightly irregular feather
save(np.dstack([mu, al * 255]), f'{P}/rsvp.webp', 82, 100)   # a smooth feather needs a finely kept alpha
g = mu.mean(2, keepdims=True)
sep = np.clip(g * np.array([1.07, 0.95, 0.78], np.float32) + np.array([14, 6, -6], np.float32), 0, 255)
save(np.dstack([sep, al * 255]), f'{P}/rsvp-sepia.webp', 72, 100)
print('rsvp', mu.shape[:2])

# 2. Vratham, toned down
v = cv2.cvtColor(cv2.imread(f'{SRC}/58.jpg'), cv2.COLOR_BGR2RGB).astype(np.float32)
v = cv2.resize(v, (780, round(v.shape[0] * 780 / v.shape[1])), interpolation=cv2.INTER_AREA)
lum = v.mean(2, keepdims=True)
v = lum + (v - lum) * 0.62                                              # a third less saturated
v = v * 0.82 + np.array([10, 6, 14], np.float32)                        # and a little darker, toward dusk
v = (v - 128) * 0.92 + 128                                              # softer contrast
save(ragged(v, 60, 80, 58), f'{P}/vratham.webp')
print('vratham', v.shape[:2])
