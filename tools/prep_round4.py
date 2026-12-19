# Prepares the fourth round of images (run from the repository root; originals in SRC):
#   the Vizag coast behind the seal, the watercolour Ganesha for the doorway, the Sita-Rama kalyanam
#   for the wedding (its printed text painted out), the brass deepam for Things to know (extended
#   upward into darkness so the notes sit above the lamp), and the couple's portrait for the RSVP form.
import numpy as np, cv2, sys
from PIL import Image
SRC = sys.argv[1]; P = 'assets/paint'

def to_alpha(rgb):
    c = rgb.astype(np.float32) / 255
    al = np.clip((1 - c).max(2), 0, 1); al = np.clip((al - 0.045) / 0.955, 0, 1); al = cv2.GaussianBlur(al, (0, 0), 0.6)
    col = np.clip(1 - (1 - c) / np.maximum(al, 1e-4)[..., None], 0, 1)
    return np.dstack([col * 255, al * 255])

def noise1d(n, sc, seed):
    g = np.random.default_rng(seed).random(int(n / sc) + 3).astype(np.float32)
    return cv2.resize(g[None, :], (n, 1), interpolation=cv2.INTER_CUBIC)[0]

def ragged_alpha(h, w, top, bottom, seed=1):
    yy = np.arange(h, dtype=np.float32)[:, None]; al = np.ones((h, w), np.float32); rng = np.random.default_rng(seed)
    for side, d in (('t', top), ('b', bottom)):
        if not d: continue
        n = noise1d(w, 70, seed) * 0.65 + noise1d(w, 22, seed + 5) * 0.35
        edge = d * (0.45 + 0.75 * n); dist = yy if side == 't' else (h - 1 - yy)
        t = np.clip(dist / edge[None, :], 0, 1)
        g = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), 7); g = (g - g.mean()) / g.std()
        t = np.clip(t + g * 0.10 * (t < 1) * (t > 0), 0, 1); al = np.minimum(al, t * t * (3 - 2 * t))
    return al

def webp(arr, path, q=78):
    mode = 'RGBA' if arr.shape[2] == 4 else 'RGB'
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode).save(path, quality=q, alpha_quality=60, method=6)

def paint_out(img, mask, r=9):
    """Fill masked marks from the smooth background around them."""
    return cv2.inpaint(img, (mask > 0).astype(np.uint8) * 255, r, cv2.INPAINT_TELEA)

# 1. The Vizag coast behind the seal: quote painted out, a cinematic grade, phone and desktop crops
v = cv2.imread(f'{SRC}/vizag.jpg')
g = cv2.cvtColor(v, cv2.COLOR_BGR2GRAY).astype(np.int16)
box = np.zeros_like(g, bool); box[175:235, 265:760] = True
text = box & (g - cv2.medianBlur(g.astype(np.uint8), 31).astype(np.int16) > 9)
# cover the quote's line with real cloud texture from higher up, through a soft, wide-feathered patch
band = np.zeros(g.shape, np.float32); band[183:229, 262:768] = 1
band = cv2.GaussianBlur(band, (0, 0), 9); band = np.clip(band * 1.9, 0, 1)[..., None]
vf = v.astype(np.float32)
src = np.roll(vf, 74, axis=0)                                           # the clouds 74 px higher up
low = lambda x: cv2.GaussianBlur(x, (0, 0), 22)
src = src * (low(vf * (1 - band)) / np.maximum(low(1 - band[..., 0]), 1e-3)[..., None]) / np.maximum(low(src), 1)   # matched to the tone around the line
v = np.clip(vf * (1 - band) + src * band, 0, 255).astype(np.uint8)
f = v.astype(np.float32) / 255
lum = f.mean(2, keepdims=True)
f = (f - 0.5) * 1.08 + 0.5                                              # a touch more contrast
f = f + (0.5 - lum) * np.array([0.03, 0.0, -0.03]) * 1.0                # cool, teal shadows (BGR)
f = f + np.clip(lum - 0.55, 0, 1) * np.array([-0.05, 0.02, 0.08])       # warm highlights on the sand and the breaking waves
hsv = cv2.cvtColor(np.clip(f, 0, 1).astype(np.float32), cv2.COLOR_BGR2HSV); hsv[..., 1] *= 1.12
f = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
h, w = f.shape[:2]; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
vig = 1 - 0.28 * np.clip(np.hypot((xx - w * .52) / (w * .75), (yy - h * .5) / (h * .7)) - 0.35, 0, 1)
f = np.clip(f * vig[..., None], 0, 1)
out = (f * 255).astype(np.uint8)
cv2.imwrite('assets/gate-vizag-portrait.jpg', out[:, 230:821], [cv2.IMWRITE_JPEG_QUALITY, 84])
cv2.imwrite('assets/gate-vizag-landscape.jpg', cv2.resize(out[300:940, :], (1280, 800), interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 84])
top = out[:30, 230:821].reshape(-1, 3).mean(0)[::-1]; print('gate top colour #%02x%02x%02x' % tuple(int(c) for c in top))
topL = out[300:330].reshape(-1, 3).mean(0)[::-1]; print('gate landscape top #%02x%02x%02x' % tuple(int(c) for c in topL))

# 2. The watercolour Ganesha, without its paper (the long drips fade out below the rock)
gn = np.asarray(Image.open(f'{SRC}/ganesha2.jpg').convert('RGB')).astype(np.float32)
bg = np.median(np.concatenate([gn[20:60, 40:120].reshape(-1, 3), gn[-60:-20, 40:120].reshape(-1, 3), gn[20:60, -120:-40].reshape(-1, 3)]), 0)
gn = np.clip(gn * 255 / bg, 0, 255)
gn = gn[40:1150, 60:790]                                                # the figure, its halo and the splashes
hh = gn.shape[0]; fade = np.clip((np.arange(hh) - hh * 0.84) / (hh * 0.16), 0, 1)[:, None, None]
gn = gn * (1 - fade) + 255 * fade
gn = cv2.resize(gn, (584, round(gn.shape[0] * 584 / gn.shape[1])), interpolation=cv2.INTER_AREA)
webp(to_alpha(gn), f'{P}/ganesha-sm.webp', 76); print('ganesha', gn.shape)

# 3. The kalyanam for the wedding: website, logo and Telugu lines painted out of the cream sky
k = cv2.imread(f'{SRC}/kalyanam.jpg')
kg = cv2.cvtColor(k, cv2.COLOR_BGR2GRAY).astype(np.int16)
bgk = cv2.medianBlur(cv2.medianBlur(k, 61), 61)
diff = np.abs(k.astype(np.int16) - bgk.astype(np.int16)).max(2)
marks = diff > 14
region = np.zeros_like(marks); region[:540, :] = True
region[440:, :300] = False; region[440:, 830:] = False                  # keep the banana leaves
m = cv2.dilate((marks & region).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32)
# the cream sky is a smooth gradient: rebuild it from the clean pixels around the marks and use it everywhere above the couple
kf = k.astype(np.float32); keep = 1 - m
num = cv2.GaussianBlur(kf * keep[..., None], (0, 0), 28); den = cv2.GaussianBlur(keep, (0, 0), 28)[..., None]
sky = num / np.maximum(den, 1e-3)
sky_region = region.astype(np.float32)
leaves = cv2.dilate((diff > 14).astype(np.uint8) * (~region).astype(np.uint8), np.ones((15, 15), np.uint8)).astype(np.float32)
sky_region = cv2.GaussianBlur(sky_region * (1 - leaves), (0, 0), 12)
grain = (np.random.default_rng(3).random(kf.shape[:2]).astype(np.float32)[..., None] - 0.5) * 3
k = np.clip(kf * (1 - sky_region[..., None]) + (sky + grain) * sky_region[..., None], 0, 255).astype(np.uint8)
kr = cv2.cvtColor(k, cv2.COLOR_BGR2RGB)
kr = cv2.resize(kr, (780, round(1280 * 780 / 1024)), interpolation=cv2.INTER_AREA).astype(np.float32)
a = ragged_alpha(kr.shape[0], 780, 60, 100, 57)
webp(np.dstack([kr, a * 255]), f'{P}/wedding.webp')
gk = kr.mean(2, keepdims=True)
dim = (kr * 0.35 + gk * 0.65) * 0.32 + np.array([18, 10, 6], np.float32)
webp(np.dstack([dim, a * 255]), f'{P}/wedding-dim.webp', 74)
hk, wk = kr.shape[:2]; yy, xx = np.mgrid[0:hk, 0:wk].astype(np.float32)
ang = np.arctan2(xx - wk * 0.5, yy + hk * 0.3)
beams = (0.5 + 0.5 * np.cos(ang * 20 + 0.4) * (0.6 + 0.4 * np.cos(ang * 6))) ** 2
fall = np.clip(1 - np.hypot(xx - wk * 0.5, yy + hk * 0.3) / (hk * 1.4), 0, 1) ** 1.1
ray = cv2.GaussianBlur(beams * fall, (0, 0), 10) * a * 0.9
webp(np.dstack([np.full((hk, wk, 3), (255, 228, 168), np.float32), ray * 255]), f'{P}/wedding-rays.webp', 70)
print('wedding', kr.shape)

# 4. The deepam for Things to know: the photo extended upward into its own darkness, in four heights
d = np.asarray(Image.open(f'{SRC}/deepam.jpg').convert('RGB')).astype(np.float32)
d = cv2.resize(d, (780, round(1280 * 780 / 1040)), interpolation=cv2.INTER_AREA)
PH = d.shape[0]
prof = cv2.GaussianBlur(d[:60].mean(0, keepdims=True), (0, 0), 40)  # the colour along the photo's top edge, softened
deep = np.array([12, 8, 6], np.float32)
for n, E in enumerate((700, 820, 940, 1060)):
    y = np.arange(E, dtype=np.float32)[:, None, None] / E
    ext = deep * (1 - y ** 2) + prof * (y ** 2)                         # darkness above, easing into the photo
    grain = (np.random.default_rng(n).random((E, 780, 1)).astype(np.float32) - 0.5) * 4
    img = np.concatenate([ext + grain, d])
    B = 140                                                              # blend the seam
    w = np.linspace(0, 1, B, dtype=np.float32)[:, None, None]
    img[E:E + B] = (prof + (np.random.default_rng(9).random((B, 780, 1)) - .5) * 4) * (1 - w) + d[:B] * w
    a = ragged_alpha(img.shape[0], 780, 60, 90, 70 + n)
    webp(np.dstack([img, a * 255]), f'{P}/deepam-{n}.webp', 76)
    print('deepam', n, img.shape[0])

# 5. The couple's portrait, out of its screenshot border
c = np.asarray(Image.open(f'{SRC}/couple.jpg').convert('RGB'))
lit = c.astype(np.int16).max(2) > 45
ys, xs = np.where(lit)
x0, x1, y0, y1 = xs.min() + 22, xs.max() - 22, ys.min() + 18, ys.max() - 18
pc = Image.fromarray(c[y0:y1, x0:x1]); pc = pc.resize((720, round(pc.height * 720 / pc.width)), Image.LANCZOS)
pc.save('assets/photos/couple-portrait.jpg', quality=84); print('portrait', pc.size, (x0, y0, x1, y1))
