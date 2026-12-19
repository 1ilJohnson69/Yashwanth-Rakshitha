# The Radisson Blu venue for the Vizag reception (run from the repository root: python3 tools/prep_venue.py SRC SRC_PAINTINGS)
#   - the ballroom painting gets more starry navy sky below its spotlight, so the venue photos fit under the details
#   - the two venue photos are cropped clean (no black bar; no logo, slogan or search icon) and sharpened for phones
import numpy as np, cv2, sys
from PIL import Image
SRC, PAINT_SRC = sys.argv[1], sys.argv[2]; P = 'assets/paint'

def noise1d(n, sc, seed):
    g = np.random.default_rng(seed).random(int(n / sc) + 3).astype(np.float32)
    return cv2.resize(g[None, :], (n, 1), interpolation=cv2.INTER_CUBIC)[0]
def ragged(rgb, top, bottom, seed=1):
    h, w, _ = rgb.shape; yy = np.arange(h, dtype=np.float32)[:, None]; al = np.ones((h, w), np.float32); rng = np.random.default_rng(seed)
    for side, d in (('t', top), ('b', bottom)):
        n = noise1d(w, 70, seed) * 0.65 + noise1d(w, 22, seed + 5) * 0.35
        edge = d * (0.45 + 0.75 * n); dist = yy if side == 't' else (h - 1 - yy)
        t = np.clip(dist / edge[None, :], 0, 1)
        g = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), 7); g = (g - g.mean()) / g.std()
        t = np.clip(t + g * 0.10 * (t < 1) * (t > 0), 0, 1); al = np.minimum(al, t * t * (3 - 2 * t))
    rim = np.clip(1 - np.abs(al - 0.55) / 0.25, 0, 1) * 0.10
    return np.dstack([np.clip(rgb * (1 - rim[..., None]), 0, 255), al * 255])
def save(arr, path, q=78):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA' if arr.shape[2] == 4 else 'RGB').save(path, quality=q, alpha_quality=60, method=6)

# 1. the ballroom painting, with more night sky below the spotlight
a = cv2.cvtColor(cv2.imread(f'{PAINT_SRC}/56.jpg'), cv2.COLOR_BGR2RGB).astype(np.float32)   # 941 x 1672
H, W = a.shape[:2]; CUT, INS, X = int(0.38 * H), 560, 48
base = cv2.GaussianBlur(a[CUT - 60:CUT + 60], (0, 0), 25).mean(0, keepdims=True)           # the navy at the cut, softened
fill = np.repeat(base, INS, 0)
rng = np.random.default_rng(12)
stars = np.zeros((INS, W), np.float32)
for _ in range(int(INS * W / 2600)):                                                        # new stars, like the painting's own
    y, x = rng.integers(0, INS), rng.integers(0, W); stars[y, x] = rng.uniform(0.35, 1.0)
stars = cv2.GaussianBlur(stars, (0, 0), 0.8) * 3 + cv2.GaussianBlur(stars, (0, 0), 2.5) * 0.9
fill = fill + np.clip(stars, 0, 1)[..., None] * np.array([255, 236, 190], np.float32) * 0.85
top, bot = a[:CUT].copy(), a[CUT:].copy()
w = np.linspace(0, 1, X, dtype=np.float32)[:, None, None]
fill[:X] = top[-X:] * (1 - w) + fill[:X] * w                                                # soft seams into the painting
fill[-X:] = fill[-X:] * (1 - w) + bot[:X] * w
img = np.concatenate([top, fill, bot])
img = cv2.resize(img, (780, round(img.shape[0] * 780 / W)), interpolation=cv2.INTER_AREA)
rec = ragged(img, 80, 60, 56)
save(rec, f'{P}/receptions.webp')
dark = rec.copy(); dark[..., :3] = rec[..., :3] * 0.16 + np.array([6, 10, 24], np.float32)
save(dark, f'{P}/receptions-dark.webp', 74)
print('receptions', rec.shape[:2], 'cut at %.1f%%, room %.1f%%' % (CUT / (H + INS) * 100, INS / (H + INS) * 100))

# 2. the venue photos
def sharpen(bgr):
    bl = cv2.GaussianBlur(bgr, (0, 0), 1.2); return cv2.addWeighted(bgr, 1.4, bl, -0.4, 0)
hall = cv2.imread(f'{SRC}/radisson-hall.jpg')[4:722]                     # the black bar along the bottom cropped off
gate = cv2.imread(f'{SRC}/radisson-gate.jpg')[300:925]                   # between the logo over the sky and the slogan on the drive
for name, im in (('radisson-hall', hall), ('radisson-gate', gate)):
    im = sharpen(cv2.resize(im, (960, round(im.shape[0] * 960 / im.shape[1])), interpolation=cv2.INTER_LANCZOS4))
    Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)).save(f'assets/photos/{name}.webp', quality=82, method=6)
    print(name, im.shape[:2])
