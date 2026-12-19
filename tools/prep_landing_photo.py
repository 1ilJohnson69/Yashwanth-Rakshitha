# The landing as a photograph: the gopuram by its pool in the misty hills, in two aligned layers
#   landing-bg.webp: the whole scene, its hazy top fading out so it melts into the sky above it
#   landing-fg.webp: the gopuram (and everything below its cornice) cut out, laid over the words,
#                    so the names float up from behind the tower
# and the new family photo for the groom's frame. Run from the repository root: python3 tools/prep_landing_photo.py SRC
import numpy as np, cv2, sys
from PIL import Image
SRC = sys.argv[1]; P = 'assets/paint'

img = cv2.imread(f'{SRC}/temple-photo.jpg')                      # 720 x 1280
H, W = img.shape[:2]
# a gentle sharpen for phone screens, and a touch of warmth in the stone
blur = cv2.GaussianBlur(img, (0, 0), 1.2)
img = cv2.addWeighted(img, 1.35, blur, -0.35, 0)
f = img.astype(np.float32) / 255
lum = f.mean(2, keepdims=True)
f = f + np.clip(lum - 0.35, 0, 1) * np.array([-0.012, 0.004, 0.02])  # warm the mid-tones and highlights (BGR)
img = (np.clip(f, 0, 1) * 255).astype(np.uint8)

# the tower's outline, refined by GrabCut
poly = np.array([(238, 118), (482, 118), (486, 200), (510, 280), (525, 360), (545, 440), (565, 520), (595, 600), (610, 665), (612, 800),
                 (113, 800), (112, 665), (125, 600), (155, 520), (175, 440), (195, 360), (210, 280), (234, 200)], np.int32)
inside = np.zeros((H, W), np.uint8); cv2.fillPoly(inside, [poly], 1)
gc = np.full((H, W), cv2.GC_BGD, np.uint8)
gc[cv2.dilate(inside, np.ones((41, 41), np.uint8)) > 0] = cv2.GC_PR_BGD
gc[inside > 0] = cv2.GC_PR_FGD
gc[cv2.erode(inside, np.ones((31, 31), np.uint8)) > 0] = cv2.GC_FGD
gc[760:] = cv2.GC_FGD                                             # the base, the jungle and the pool are all in front
bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
cv2.grabCut(img, gc, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
fg = np.isin(gc, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(fg)            # keep the tower and the ground, drop stray specks
keep = np.zeros_like(fg)
for i in range(1, n):
    if st[i][4] > 1500: keep[lab == i] = 1
fg_a = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 0.9)
fg_a[780:] = 1

rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB).astype(np.float32)
yy = np.arange(H, dtype=np.float32)[:, None]
top = np.clip(yy / (H * 0.075), 0, 1); top = top * top * (3 - 2 * top); top = np.repeat(top, W, 1)   # the hazy sky at the very top fades out
# the pool dissolves into the paper below with a soft, irregular watercolour edge, so the page continues the photograph
def n1(sc, seed):
    g = np.random.default_rng(seed).random(int(W / sc) + 3).astype(np.float32)
    return cv2.resize(g[None, :], (W, 1), interpolation=cv2.INTER_CUBIC)[0]
depth = H * (0.2 + 0.07 * (n1(70, 3) * 0.65 + n1(20, 4) * 0.35))           # 20-27% of the height, varying across
bot = np.clip((H - 1 - yy) / depth[None, :], 0, 1)
blot = cv2.GaussianBlur(np.random.default_rng(6).random((H, W)).astype(np.float32), (0, 0), 8); blot = (blot - blot.mean()) / blot.std()
bot = np.clip(bot + blot * 0.07 * (bot < 1) * (bot > 0), 0, 1); bot = bot * bot * (3 - 2 * bot)
Image.fromarray(np.dstack([rgb, top * bot * 255]).astype(np.uint8), 'RGBA').save(f'{P}/landing-bg.webp', quality=80, alpha_quality=70, method=6)
Image.fromarray(np.dstack([rgb, fg_a * bot * 255]).astype(np.uint8), 'RGBA').save(f'{P}/landing-fg.webp', quality=80, alpha_quality=70, method=6)
sky = img[:24].reshape(-1, 3).mean(0)[::-1]
print('sky colour at the top of the photo: #%02x%02x%02x' % tuple(int(c) for c in sky))

# the groom's family, at 3:2 for the painted frame
g = Image.open(f'{SRC}/groom-family2.jpg').convert('RGB')
gw, gh = g.size; th = round(gw / 1.5)
y0 = max(0, (gh - th) // 2); g = g.crop((0, y0, gw, y0 + min(th, gh))).resize((960, 640), Image.LANCZOS)
g.save('assets/photos/groom-family.jpg', quality=86)
print('family', g.size)
