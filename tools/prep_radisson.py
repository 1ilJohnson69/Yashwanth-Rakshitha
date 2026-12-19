# The Radisson Blu Resort, Visakhapatnam: the client's watercolour illustration, made to sit on the page's paper,
# plus its pen strokes for the drawn-on reveal (like the celebrations' gopuram).
# Run from the repository root: python3 tools/prep_radisson.py path/to/radisson-watercolour.png
import numpy as np, cv2, sys
from PIL import Image
SRC = sys.argv[1]; P = 'assets/paint'

im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
H, W = im.shape[:2]
# the paper around the painting, normalised to white, then made transparent (the same as laying it on the page)
corners = np.concatenate([im[:12, :12].reshape(-1, 3), im[:12, -12:].reshape(-1, 3), im[-12:, :12].reshape(-1, 3), im[-12:, -12:].reshape(-1, 3)])
paper = np.median(corners, 0)
c = np.clip(im / paper, 0, 1)
al = np.clip((1 - c).max(2), 0, 1); al = np.clip((al - 0.035) / 0.965, 0, 1); al = cv2.GaussianBlur(al, (0, 0), 0.6)
col = np.clip(1 - (1 - c) / np.maximum(al, 1e-4)[..., None], 0, 1)
rgba = np.dstack([col * 255, al * 255])
w2 = 780; h2 = round(H * w2 / W)
out = cv2.resize(rgba, (w2, h2), interpolation=cv2.INTER_AREA)
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA').save(f'{P}/radisson.webp', quality=82, alpha_quality=70, method=6)
print('radisson', (h2, w2))

# the pen strokes, drawn in three passes (longest first, top to bottom within each)
g = cv2.cvtColor(cv2.resize(im, (w2, h2), interpolation=cv2.INTER_AREA).astype(np.uint8), cv2.COLOR_RGB2GRAY)
e = cv2.Canny(cv2.GaussianBlur(g, (0, 0), 1.4), 55, 140)
cs, _ = cv2.findContours(e, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
strokes = []
for ct in cs:
    L = cv2.arcLength(ct, False)
    if L < 30: continue
    pts = cv2.approxPolyDP(ct, 1.0, False)[:, 0, :]
    strokes.append((L, pts[: max(2, (len(pts) + 1) // 2)]))
strokes.sort(key=lambda s: -s[0])
strokes = strokes[:700]                                                # enough lines to read as a drawing, light enough for phones
n = len(strokes); groups = [strokes[:int(n * .12)], strokes[int(n * .12):int(n * .4)], strokes[int(n * .4):]]
paths = ''.join(f'<path class="p{i + 1}" pathLength="1" d="' + ''.join('M' + ' '.join(f'{x},{y}' for x, y in p) for _, p in sorted(grp, key=lambda s: s[1][:, 1].mean())) + '"/>'
                for i, grp in enumerate(groups))
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w2} {h2}" class="draw" aria-hidden="true">'
       '<g fill="none" stroke="#3A281C" stroke-linecap="round" stroke-linejoin="round">' + paths + '</g></svg>')
open(f'{P}/radisson-sketch.svg', 'w').write(svg)
print('strokes', n, 'svg KB', len(svg) // 1024)
