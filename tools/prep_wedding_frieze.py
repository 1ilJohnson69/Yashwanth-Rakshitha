# The wedding section's painting: Sita Rama pattabhishekam, a Cheriyal-style frieze, printed on the section's beige.
#
#   python3 tools/prep_wedding_frieze.py SOURCE.jpg UPSCALED_X4.png
#
# SOURCE is the frieze as sent (a JPEG lying on its side, 675 x 1200). UPSCALED_X4 is the same crop, enlarged 4x by
# Real-ESRGAN's anime-video model (realesrgan-ncnn-vulkan, run on the CPU through Mesa's lavapipe):
#   python3 tools/prep_wedding_frieze.py SOURCE.jpg --crop crop.png
#   realesrgan-ncnn-vulkan -i crop.png -o crop_x4.png -n realesr-animevideov3 -s 4
#
# The frieze is ~20 figures long; a phone shows its heart: the sage, the whisk-bearer, Rama and Sita on the throne under
# the royal umbrella, Hanuman at their feet, and two of the brothers. The model draws crisp outlines and clean flat colour
# but re-draws the faces, so each face is taken from a faithful enlargement (cleaned, Lanczos, sharpened), blended in.
# The white of the drawing becomes the section's beige (multiplied, like ink on paper); the cut sides fade into it.
import sys, numpy as np, cv2
from PIL import Image

P = 'assets/paint'
W3, H3 = 1170, 2022                      # the painting's box (780 x 1348 at 2x before; now 3x, for 3x phone screens)
BEIGE = np.array([250, 243, 227], np.float32)
CROP = (306, 171, 949, 609)              # in the upright frieze (1200 x 675): the kept figures, with a 24 px margin
KEEP_X = (24, 619)                       # within the crop: the part that spans the screen's width (the margin fades out)
FEET_Y, FEET_AT = 397, 1785              # within the crop, the lowest feet (Hanuman's); where they sit in the box

def noise1d(n, sc, seed):
    g = np.random.default_rng(seed).random(int(n / sc) + 3).astype(np.float32)
    return cv2.resize(g[None, :], (n, 1), interpolation=cv2.INTER_CUBIC)[0]

def ragged_alpha(h, w, top, bottom, seed=1):   # the same soft, uneven watercolour edge as the other paintings
    yy = np.arange(h, dtype=np.float32)[:, None]; al = np.ones((h, w), np.float32); rng = np.random.default_rng(seed)
    for side, d in (('t', top), ('b', bottom)):
        n = noise1d(w, 105, seed) * 0.65 + noise1d(w, 33, seed + 5) * 0.35
        edge = d * (0.45 + 0.75 * n); dist = yy if side == 't' else (h - 1 - yy)
        t = np.clip(dist / edge[None, :], 0, 1)
        g = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), 10); g = (g - g.mean()) / g.std()
        t = np.clip(t + g * 0.10 * (t < 1) * (t > 0), 0, 1); al = np.minimum(al, t * t * (3 - 2 * t))
    return al

def webp(arr, path, q=82):
    mode = 'RGBA' if arr.shape[2] == 4 else 'RGB'
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode).save(path, quality=q, alpha_quality=70, method=6)
    print(path, arr.shape[1], 'x', arr.shape[0])

src = Image.open(sys.argv[1]).convert('RGB').rotate(90, expand=True)     # upright: the heads were pointing right
crop = cv2.cvtColor(np.asarray(src.crop(CROP)), cv2.COLOR_RGB2BGR)
if len(sys.argv) > 3 and sys.argv[2] == '--crop':
    cv2.imwrite(sys.argv[3], crop); print('crop written for the upscaler:', sys.argv[3]); sys.exit()
H, W = crop.shape[:2]

# the faithful enlargement (2x): the JPEG's smudges lifted, enlarged, the edges crisped back
dn = cv2.fastNlMeansDenoisingColored(crop, None, 3, 5, 5, 15)                    # light: the eyelids and lips are fine lines
up = cv2.resize(dn, (W * 2, H * 2), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
faithful = np.clip(up + (up - cv2.GaussianBlur(up, (0, 0), 1.0)) * 1.9, 0, 255)       # crisped hard, to sit with the model's lines
faithful = cv2.bilateralFilter(faithful.astype(np.uint8), 5, 12, 2).astype(np.float32)

# the model's enlargement, brought to the same 2x
ai = cv2.resize(cv2.imread(sys.argv[2]), (W * 2, H * 2), interpolation=cv2.INTER_AREA).astype(np.float32)

# each face from the faithful version, its colour matched to the model's (so skin tones agree), feathered in
faces = [(285, 150, 26, 31), (391, 148, 24, 28), (162, 126, 22, 24), (88, 210, 31, 30),
         (260, 275, 24, 18), (483, 133, 22, 23), (540, 138, 20, 26)]      # centre x, y, radius x, y (crop px)
yy, xx = np.mgrid[0:H * 2, 0:W * 2].astype(np.float32)
out = ai.copy()
fl = cv2.cvtColor(faithful.astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
al = cv2.cvtColor(ai.astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
for cx, cy, rx, ry in faces:
    d = np.hypot((xx - cx * 2) / (rx * 2), (yy - cy * 2) / (ry * 2))
    m = np.clip((1.25 - d) / 0.45, 0, 1); m = m * m * (3 - 2 * m)
    core = d < 1
    shift = np.median(al[core], 0) - np.median(fl[core], 0)
    matched = cv2.cvtColor(np.clip(fl + shift, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
    out = out * (1 - m[..., None]) + matched * m[..., None]

# into the painting's box: the kept span fills the width, the lowest feet at FEET_AT
k = W3 / ((KEEP_X[1] - KEEP_X[0]) * 2)
fr = cv2.resize(out, (round(W * 2 * k), round(H * 2 * k)), interpolation=cv2.INTER_AREA)
ox, oy = -round(KEEP_X[0] * 2 * k), FEET_AT - round(FEET_Y * 2 * k)
canvas = np.full((H3, W3, 3), 255, np.float32)
fy0, fx0 = max(0, -oy), max(0, -ox)
cy0, cx0 = max(0, oy), max(0, ox)
hh, ww = min(H3 - cy0, fr.shape[0] - fy0), min(W3 - cx0, fr.shape[1] - fx0)
canvas[cy0:cy0 + hh, cx0:cx0 + ww] = fr[fy0:fy0 + hh, fx0:fx0 + ww]
# the cut sides fade into the paper
xs = np.arange(W3, dtype=np.float32)
side = np.clip(np.minimum(xs, W3 - 1 - xs) / 84, 0, 1); side = side * side * (3 - 2 * side)
canvas = 255 - (255 - canvas) * side[None, :, None]
# printed on the beige: white becomes the paper, the colours and the ink stay
rgb = cv2.cvtColor(canvas.astype(np.uint8), cv2.COLOR_BGR2RGB).astype(np.float32)
paper = BEIGE[None, None, :] * (1 + (np.random.default_rng(9).random((H3, W3, 1)).astype(np.float32) - 0.5) * 0.008)
art = paper * rgb / 255
a = ragged_alpha(H3, W3, 90, 150, 57)
webp(np.dstack([art, a * 255]), f'{P}/wedding.webp', 84)

# the dim mandapam the light floods into, and the shafts of light (as before)
gk = art.mean(2, keepdims=True)
dim = (art * 0.35 + gk * 0.65) * 0.32 + np.array([18, 10, 6], np.float32)
webp(np.dstack([dim, a * 255]), f'{P}/wedding-dim.webp', 70)
hk, wk = H3, W3; yy, xx = np.mgrid[0:hk, 0:wk].astype(np.float32)
ang = np.arctan2(xx - wk * 0.5, yy + hk * 0.3)
beams = (0.5 + 0.5 * np.cos(ang * 20 + 0.4) * (0.6 + 0.4 * np.cos(ang * 6))) ** 2
fall = np.clip(1 - np.hypot(xx - wk * 0.5, yy + hk * 0.3) / (hk * 1.4), 0, 1) ** 1.1
ray = cv2.GaussianBlur(beams * fall, (0, 0), 15) * a * 0.9
webp(np.dstack([np.full((hk, wk, 3), (255, 228, 168), np.float32), ray * 255]), f'{P}/wedding-rays.webp', 70)
