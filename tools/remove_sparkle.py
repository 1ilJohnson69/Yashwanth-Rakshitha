# Usage: python3 tools/remove_sparkle.py PHOTO OUT X Y   (the sparkle-shaped mark the image generator leaves, near X,Y)
# lift a semi-transparent white four-point sparkle off a photo: fit its shape (an astroid) and its opacity,
# then undo the blend: original = (pixel - a * 255) / (1 - a)
import numpy as np, cv2, sys
from PIL import Image
src, out, cx0, cy0 = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
P = 70; y0, x0 = cy0 - P, cx0 - P
reg = im[y0:y0 + 2 * P, x0:x0 + 2 * P]
lum = reg.mean(2); sat = reg.max(2) - reg.min(2)
bg = cv2.medianBlur(lum.astype(np.uint8), 41).astype(np.float32)
boost = np.clip((lum - bg) / np.maximum(255 - bg, 1), 0, 1) * (sat < 120)
yy, xx = np.mgrid[0:2 * P, 0:2 * P].astype(np.float32)
def astroid(cx, cy, R, soft=1.0):
    d = (np.abs(xx - cx) / R) ** (2 / 3) + (np.abs(yy - cy) / R) ** (2 / 3)
    return np.clip((1 - d) * R / (3 * soft) + 0.5, 0, 1)
best = None
for R in np.arange(28, 52, 1.0):
    for cx in np.arange(P - 10, P + 11, 1.0):
        for cy in np.arange(P - 10, P + 11, 1.0):
            m = astroid(cx, cy, R)
            sc = (boost * m).sum() / np.sqrt(m.sum()) - 0.15 * (boost * (1 - m) * (astroid(cx, cy, R * 1.25) > 0)).sum() / np.sqrt(m.sum())
            if best is None or sc > best[0]: best = (sc, cx, cy, R)
_, cx, cy, R = best
m = astroid(cx, cy, R)
# opacity: compare wood just inside the star with wood just outside it
inner = (astroid(cx, cy, R * 0.85) > 0.99) & (sat < 70)
outer = (astroid(cx, cy, R * 1.35) > 0.5) & (m < 0.01) & (sat < 70)
o_w = np.median(reg[outer], 0); p_w = np.median(reg[inner], 0)
a = float(np.clip(np.mean((p_w - o_w) / np.maximum(255 - o_w, 1)), 0.05, 0.8))
A = (m * a)[..., None]
fixed = np.clip((reg - A * 255) / np.maximum(1 - A, 0.2), 0, 255)
# the star's own soft rim leaves a hairline: repair that thin band from its surroundings
d = (np.abs(xx - cx) / R) ** (2 / 3) + (np.abs(yy - cy) / R) ** (2 / 3)
band = (np.abs(d - 1) < 0.075).astype(np.uint8)
band = cv2.dilate(band, np.ones((3, 3), np.uint8))
fixed = cv2.inpaint(fixed.astype(np.uint8), band, 3, cv2.INPAINT_TELEA).astype(np.float32)
res = im.copy(); res[y0:y0 + 2 * P, x0:x0 + 2 * P] = fixed
Image.fromarray(res.astype(np.uint8)).save(out, quality=95)
print(f'star at ({x0 + cx:.0f},{y0 + cy:.0f}) R={R} opacity={a:.2f}')
Image.fromarray(np.hstack([reg, fixed]).astype(np.uint8)).resize((560, 280)).save(out.rsplit('.', 1)[0] + '_cmp.png')
