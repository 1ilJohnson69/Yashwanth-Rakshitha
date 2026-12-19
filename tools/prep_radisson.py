# The Radisson Blu Resort, Visakhapatnam as an ink sketch with watercolour washes, in the style of the
# celebrations' gopuram, plus its pencil strokes for the drawn-on reveal.
# Run from the repository root: python3 tools/prep_radisson.py SRC   (SRC holds radisson-gate.jpg)
import numpy as np, cv2, sys
from PIL import Image
SRC = sys.argv[1]; P = 'assets/paint'
rng = np.random.default_rng(21)

def fbm(h, w, base, seed, oct=4):
    s = np.zeros((h, w), np.float32); amp, tot = 1, 0
    for o in range(oct):
        g = np.random.default_rng(seed + o).random((int(h / (base / 2 ** o)) + 3, int(w / (base / 2 ** o)) + 3)).astype(np.float32)
        s += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); tot += amp; amp *= .5
    return s / tot

src = cv2.imread(f'{SRC}/radisson-gate.jpg')[330:915, :]           # the building, its gates and the start of the drive
src = cv2.resize(src, (1170, round(src.shape[0] * 1170 / src.shape[1])), interpolation=cv2.INTER_AREA)
H, W = src.shape[:2]
gray = cv2.cvtColor(src, cv2.COLOR_BGR2GRAY).astype(np.float32)

# 1. where the sky is: GrabCut learns sky and building colours (the pale stone looks a lot like the sky by brightness alone)
hsv = cv2.cvtColor(src, cv2.COLOR_BGR2HSV).astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
gc = np.full((H, W), cv2.GC_PR_FGD, np.uint8)
gc[yy < H * 0.32] = cv2.GC_PR_BGD
gc[yy < H * 0.06] = cv2.GC_BGD
gc[yy > H * 0.42] = cv2.GC_FGD
bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
cv2.grabCut(src, gc, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
sky = np.isin(gc, (cv2.GC_BGD, cv2.GC_PR_BGD)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(sky)
keep = np.zeros_like(sky)
for i in range(1, n):
    if st[i][1] == 0: keep[lab == i] = 1                             # only sky that is open to the top
sky = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 2)

# 2. the colour: a painterly simplification, lightened like transparent watercolour, with pooled pigment at the edges
styl = cv2.stylization(src, sigma_s=70, sigma_r=0.45).astype(np.float32)
lum = styl.mean(2, keepdims=True)
styl = lum + (styl - lum) * 1.05
lite = np.clip((lum - 175) / 50, 0, 1)                              # the brightest parts are left as white paper
styl = styl * (1 - lite) + 255 * lite
wash = 255 - (255 - styl) * 0.62                                    # transparent, paper showing through
edges = np.abs(cv2.Laplacian(cv2.GaussianBlur(lum[..., 0], (0, 0), 2.2), cv2.CV_32F, ksize=3))
wash = wash * (1 - np.clip(edges / 30, 0, 1)[..., None] * 0.18)       # pigment pooling along shapes
gran = (fbm(H, W, 6, 3, 2) - 0.5) * 9                               # granulation
wash = np.clip(wash + gran[..., None], 0, 255)

# 3. the ink: fine pen lines from the photograph
g0 = cv2.bilateralFilter(gray.astype(np.uint8), 7, 40, 7).astype(np.float32)  # pen lines follow shapes, not every texture
dog = cv2.GaussianBlur(g0, (0, 0), 2.2) - cv2.GaussianBlur(g0, (0, 0), 1.1)
ink = np.clip((dog - 1.2) / 6, 0, 1)
ink = cv2.GaussianBlur(ink, (0, 0), 0.6)
inkc = np.array([28, 40, 58], np.float32)                           # sepia-brown ink (BGR)
art = wash * (1 - ink[..., None]) + inkc * ink[..., None]

# 4. the painting fades into the paper: the sky is gone, the sides and the drive bleed out in an irregular wash
blot = fbm(H, W, 120, 9, 5)
fade_lr = np.clip(np.minimum(xx, W - xx) / (W * 0.08) + (blot - 0.5) * 0.9, 0, 1)
fade_b = np.clip((H - yy) / (H * 0.16) + (blot - 0.5) * 0.9, 0, 1)
alpha = (1 - sky) * fade_lr * fade_b
alpha = cv2.GaussianBlur(alpha, (0, 0), 1.2)

# 5. loose watercolour strokes in the sky behind the building, like the gopuram's
strokes = np.zeros((H, W), np.float32); sc = np.zeros((H, W, 3), np.float32)
for k, (cx, cy, ln, ang, col) in enumerate([(0.16, 0.20, 0.34, -0.42, (190, 150, 92)), (0.60, 0.12, 0.46, -0.30, (196, 160, 104)),
                                            (0.86, 0.26, 0.30, -0.44, (130, 178, 222)), (0.38, 0.27, 0.24, -0.38, (176, 186, 140)),
                                            (0.96, 0.10, 0.20, -0.30, (190, 150, 92)), (0.06, 0.46, 0.14, -0.6, (176, 186, 140))]):
    m = np.zeros((H, W), np.float32)
    x0, y0 = int(cx * W), int(cy * H); dx, dy = int(np.cos(ang) * ln * W / 2), int(np.sin(ang) * ln * W / 2)
    cv2.line(m, (x0 - dx, y0 - dy), (x0 + dx, y0 + dy), 1.0, int(H * 0.07))
    m = cv2.GaussianBlur(m, (0, 0), 7) * np.clip(fbm(H, W, 30, 40 + k, 3) * 1.6 - 0.25, 0, 1)
    strokes = np.maximum(strokes, m * 0.7); sc += m[..., None] * np.array(col, np.float32)
sc = sc / np.maximum(strokes[..., None] / 0.7, 1e-3)
sky_paint = sky * strokes
art = art * (1 - sky_paint[..., None]) + sc * sky_paint[..., None]
alpha = np.clip(alpha + sky_paint, 0, 1)

rgb = cv2.cvtColor(np.clip(art, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB)
out = cv2.resize(np.dstack([rgb, (alpha * 255).astype(np.uint8)]), (780, round(H * 780 / W)), interpolation=cv2.INTER_AREA)
Image.fromarray(out, 'RGBA').save(f'{P}/radisson.webp', quality=80, alpha_quality=70, method=6)
print('radisson', out.shape[:2])

# 6. the pen strokes, drawn in three passes (longest first) for the reveal
o = out.astype(np.float32); bg = o[..., :3] * (o[..., 3:] / 255) + 255 * (1 - o[..., 3:] / 255)
g2 = cv2.cvtColor(bg.astype(np.uint8), cv2.COLOR_RGB2GRAY)
e2 = cv2.Canny(cv2.GaussianBlur(g2, (0, 0), 1.2), 45, 120)
cs, _ = cv2.findContours(e2, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
strokes = []
for c in cs:
    L = cv2.arcLength(c, False)
    if L < 24: continue
    pts = cv2.approxPolyDP(c, 0.9, False)[:, 0, :]
    strokes.append((L, pts[: max(2, (len(pts) + 1) // 2)]))
strokes.sort(key=lambda s: -s[0])
n = len(strokes); groups = [strokes[:int(n * .12)], strokes[int(n * .12):int(n * .4)], strokes[int(n * .4):]]
paths = ''.join(f'<path class="p{i + 1}" pathLength="1" d="' + ''.join('M' + ' '.join(f'{x},{y}' for x, y in p) for _, p in sorted(g, key=lambda s: s[1][:, 1].mean())) + '"/>'
                for i, g in enumerate(groups))
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {out.shape[1]} {out.shape[0]}" class="draw" aria-hidden="true">'
       '<g fill="none" stroke="#3A281C" stroke-linecap="round" stroke-linejoin="round">' + paths + '</g></svg>')
open(f'{P}/radisson-sketch.svg', 'w').write(svg)
print('strokes', n, 'svg KB', len(svg) // 1024)
