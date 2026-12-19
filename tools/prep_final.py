# The last round of paintings (run from the repository root: python3 tools/prep_final.py SRC_PAINTINGS)
#   - RSVP: the sepia ghats at sunset with lamps floating on the water (the Hindi words on the wall painted out)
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
def save(arr, path, q=78):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA').save(path, quality=q, alpha_quality=60, method=6)

# 1. RSVP: the ghats at sunset
k = cv2.imread(f'{SRC}/68.jpg')                                        # 941 x 1672
g = cv2.cvtColor(k, cv2.COLOR_BGR2GRAY).astype(np.int16)
box = np.zeros(g.shape, bool); box[1018:1098, 798:934] = True
text = box & (cv2.medianBlur(g.astype(np.uint8), 21).astype(np.int16) - g > 22)
mask = cv2.dilate(text.astype(np.uint8), np.ones((5, 5), np.uint8)) * 255
k = cv2.inpaint(k, mask, 6, cv2.INPAINT_TELEA)
kf = k.astype(np.float32)
grain = cv2.GaussianBlur(np.random.default_rng(2).random(g.shape).astype(np.float32), (0, 0), 0.8)
mk = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 2)[..., None]
kf = kf + (grain[..., None] - 0.5) * 14 * mk                            # the repaired wall keeps its grain
rgb = cv2.cvtColor(np.clip(kf, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB).astype(np.float32)
rgb = cv2.resize(rgb, (780, round(rgb.shape[0] * 780 / rgb.shape[1])), interpolation=cv2.INTER_AREA)
save(ragged(rgb, 70, 90, 68), f'{P}/rsvp.webp')
dusk = rgb * 0.42 + np.array([10, 8, 14], np.float32)                   # before the lamps are lit
save(np.dstack([dusk, ragged(rgb, 70, 90, 68)[..., 3]]), f'{P}/rsvp-dusk.webp', 72)
# where the little flames float, for their glows
hsv = cv2.cvtColor(k, cv2.COLOR_BGR2HSV)
fl = ((hsv[..., 2] > 215) & (hsv[..., 1] > 70) & (hsv[..., 0] < 40)).astype(np.uint8)
fl[:1150] = 0
n, lab, st, cen = cv2.connectedComponentsWithStats(cv2.dilate(fl, np.ones((3, 3), np.uint8)))
spots = sorted([(int(st[i][4]), cen[i][0] / k.shape[1] * 100, cen[i][1] / k.shape[0] * 100) for i in range(1, n) if 12 < st[i][4] < 2500], reverse=True)[:9]
print('flames (x%, y%):', [(round(x, 1), round(y, 1)) for _, x, y in sorted(spots, key=lambda s: s[2])])

# 2. Vratham, toned down
v = cv2.cvtColor(cv2.imread(f'{SRC}/58.jpg'), cv2.COLOR_BGR2RGB).astype(np.float32)
v = cv2.resize(v, (780, round(v.shape[0] * 780 / v.shape[1])), interpolation=cv2.INTER_AREA)
lum = v.mean(2, keepdims=True)
v = lum + (v - lum) * 0.62                                              # a third less saturated
v = v * 0.82 + np.array([10, 6, 14], np.float32)                        # and a little darker, toward dusk
v = (v - 128) * 0.92 + 128                                              # softer contrast
save(ragged(v, 60, 80, 58), f'{P}/vratham.webp')
print('vratham', v.shape[:2])
