# Four watercolour blots (irregular, cauliflower-edged, grainy), white with alpha, in one 1024 x 256 sheet.
# The farewell's wash-in uses them to wash the paper away, so its edge looks painted rather than drawn.
# Run from the repository root: python3 tools/make_blots.py
import numpy as np, cv2
from PIL import Image
S = 256; rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
def polar_noise(n, octaves, seed):
    r = np.random.default_rng(seed); out = np.zeros(n, np.float32)
    for o in range(octaves):
        k = 3 * 2 ** o; g = r.random(k + 1).astype(np.float32); g[-1] = g[0]
        out += np.interp(np.linspace(0, k, n), np.arange(k + 1), g) * (0.55 ** o)
    return (out - out.mean()) / (out.std() + 1e-6)
sheet = np.zeros((S, S * 4), np.float32)
for b in range(4):
    cx, cy = S / 2 + rng.uniform(-8, 8), S / 2 + rng.uniform(-8, 8)
    ang = (np.arctan2(yy - cy, xx - cx) + np.pi) / (2 * np.pi) * 719
    pn = polar_noise(720, 5, 11 + b)
    rad = S * (0.3 + 0.055 * pn[ang.astype(int)])                         # the blot's ragged rim
    d = np.hypot(xx - cx, yy - cy)
    a = np.clip((rad - d) / (S * 0.07), 0, 1)                              # a soft fall-off at the rim
    for _ in range(rng.integers(3, 6)):                                    # a few satellite splashes
        sx, sy = cx + rng.uniform(-1, 1) * S * 0.36, cy + rng.uniform(-1, 1) * S * 0.36
        sr = S * rng.uniform(0.04, 0.09)
        a = np.maximum(a, np.clip((sr - np.hypot(xx - sx, yy - sy)) / (S * 0.03), 0, 1))
    grain = cv2.GaussianBlur(rng.random((S, S)).astype(np.float32), (0, 0), 1.6); grain = (grain - grain.mean()) / grain.std()
    a = np.clip(a + grain * 0.18 * (a > 0.02) * (a < 0.98), 0, 1)       # paper grain in the wet edge
    a = cv2.GaussianBlur(a, (0, 0), 1.2)
    a *= np.clip((S / 2 - np.maximum(np.abs(xx - S / 2), np.abs(yy - S / 2))) / 6, 0, 1)   # nothing reaches the tile's edge
    sheet[:, b * S:(b + 1) * S] = a
rgba = np.dstack([np.full((S, S * 4, 3), 255, np.float32), sheet * 255]).astype(np.uint8)
Image.fromarray(rgba, 'RGBA').save('assets/paint/blots.webp', lossless=True, method=6)
print('blots.webp written')
