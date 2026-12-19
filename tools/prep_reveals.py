# Layers for each section's own reveal (run from the repository root):
#   clouds that part over the countdown courtyard; a dimmed wedding with light rays that flood in;
#   the ballroom with its lights off; the white temple before dawn; and a line drawing of the
#   celebrations gopuram that is drawn stroke by stroke.
import numpy as np, cv2
from PIL import Image
P = 'assets/paint'

def fbm(h, w, base, seed, oct=5, ax=1.0):
    s = np.zeros((h, w), np.float32); amp, tot = 1, 0
    for o in range(oct):
        r = np.random.default_rng(seed + o); sc = base / 2 ** o
        g = r.random((int(h / sc) + 3, int(w / (sc * ax)) + 3)).astype(np.float32)
        s += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); tot += amp; amp *= .5
    return s / tot

def save(arr, name, q=74):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA').save(f'{P}/{name}.webp', quality=q, alpha_quality=60, method=6)

# 1. two banks of cloud that meet in the middle, each billowing at its inner edge
W, H = 520, 940
for side, seed in (('l', 3), ('r', 11)):
    x = np.linspace(0, 1, W, dtype=np.float32)[None, :]
    if side == 'r': x = 1 - x
    n = fbm(H, W, 150, seed, 6)
    edge = 0.62 + (cv2.resize(fbm(12, 1, 3, seed + 40, 2), (1, H), interpolation=cv2.INTER_CUBIC) - 0.5) * 0.3   # where the bank ends, in slow waves
    t = np.clip((edge - x) / 0.26 + (cv2.GaussianBlur(n, (0, 0), 4) - 0.5) * 1.6, 0, 1)
    a = t * t * (3 - 2 * t)
    shade = 0.86 + 0.14 * cv2.GaussianBlur(n, (0, 0), 6)               # soft grey undersides between the billows
    rgb = np.dstack([252 * shade, 249 * shade, 243 * (shade * 0.96 + 0.04)])
    save(np.dstack([rgb, a * 255]), f'cloud-{side}', 70)

# 2. the wedding, dimmed, and the shafts of light that flood it
wed = np.asarray(Image.open(f'{P}/wedding.webp').convert('RGBA')).astype(np.float32)
g = wed[..., :3].mean(2, keepdims=True)
dim = (wed[..., :3] * 0.35 + g * 0.65) * 0.32 + np.array([18, 10, 6], np.float32)
save(np.dstack([dim, wed[..., 3]]), 'wedding-dim')
h, w = wed.shape[:2]
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
ang = np.arctan2(xx - w * 0.12, yy + h * 0.25)                        # shafts from the upper left, like the painting's own light
beams = 0.5 + 0.5 * np.cos(ang * 22 + 0.7) * (0.6 + 0.4 * np.cos(ang * 7)); beams = beams ** 2
fall = np.clip(1 - np.hypot(xx - w * 0.12, yy + h * 0.25) / (h * 1.35), 0, 1) ** 1.1
ray = cv2.GaussianBlur(beams * fall, (0, 0), 10) * (wed[..., 3] / 255) * 0.9
save(np.dstack([np.full((h, w, 3), (255, 228, 168), np.float32), ray * 255]), 'wedding-rays', 70)

# 3. the ballroom with its lights off
rec = np.asarray(Image.open(f'{P}/receptions.webp').convert('RGBA')).astype(np.float32)
dark = rec[..., :3] * 0.16 + np.array([6, 10, 24], np.float32)
save(np.dstack([dark, rec[..., 3]]), 'receptions-dark')

# 4. the white temple before dawn: cool and dim
rs = np.asarray(Image.open(f'{P}/rsvp.webp').convert('RGBA')).astype(np.float32)
g = rs[..., :3].mean(2, keepdims=True)
dawn = (rs[..., :3] * 0.4 + g * 0.6) * np.array([0.72, 0.78, 0.95], np.float32)
save(np.dstack([dawn, rs[..., 3]]), 'rsvp-dawn')

# 5. the celebrations gopuram as pencil strokes, in groups drawn one after another
cel = Image.open(f'{P}/celebrations.webp').convert('RGBA')
bg = Image.new('RGBA', cel.size, (255, 255, 255, 255)); bg.alpha_composite(cel)
gray = cv2.cvtColor(np.asarray(bg.convert('RGB')), cv2.COLOR_RGB2GRAY)
edges = cv2.Canny(cv2.GaussianBlur(gray, (0, 0), 1.3), 50, 130)
cs, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
strokes = []
for c in cs:
    L = cv2.arcLength(c, False)
    if L < 26: continue
    c = cv2.approxPolyDP(c, 0.9, False)
    pts = c[:, 0, :]
    # a contour of a one-pixel line runs there and back: keep the first half
    half = pts[: max(2, (len(pts) + 1) // 2)]
    strokes.append((L, half))
strokes.sort(key=lambda s: -s[0])
groups = [strokes[:int(len(strokes) * .12)], strokes[int(len(strokes) * .12):int(len(strokes) * .4)], strokes[int(len(strokes) * .4):]]
paths = []
for gi, grp in enumerate(groups):
    grp = sorted(grp, key=lambda s: s[1][:, 1].mean())               # top to bottom within each pass
    d = ''.join('M' + ' '.join(f'{x},{y}' for x, y in p) for _, p in grp)
    paths.append(f'<path class="p{gi + 1}" pathLength="1" d="{d}"/>')
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {cel.width} {cel.height}" class="draw" aria-hidden="true">'
       '<g fill="none" stroke="#3A281C" stroke-linecap="round" stroke-linejoin="round">' + ''.join(paths) + '</g></svg>')
open(f'{P}/celebrations-sketch.svg', 'w').write(svg)
print('strokes', len(strokes), 'svg KB', len(svg) // 1024)
