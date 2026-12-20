# Recolours the wax of the seal (keeping its gold ring, its shading and its shine).
# Run from the repository root: python3 tools/recolour_seal.py SOURCE_SEAL.webp
# The seal was pink; it is now a deep maroon, which sets off the cool sea and sky of the Vizag photograph behind it.
import numpy as np, cv2, sys
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)
rgb, a = im[..., :3], im[..., 3]
h = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2HSV)[..., 0].astype(np.float32)   # 0..180
gold = cv2.GaussianBlur(((h >= 9) & (h <= 38)).astype(np.float32), (0, 0), 1.0)          # the ring is gold; the rest is wax
wax = 1 - gold
lum = rgb.mean(2)
base = np.median(lum[(wax > 0.9) & (a > 200)])                                           # the wax's own tone
DARK, MID, LIGHT = (np.array(c, np.float32) for c in ((36, 6, 12), (114, 24, 36), (232, 152, 152)))
t = np.clip(lum / base, 0, 2)
lo, hi = np.clip(t, 0, 1)[..., None], np.clip(t - 1, 0, 1)[..., None]
col = np.where((t <= 1)[..., None], DARK + (MID - DARK) * lo, MID + (LIGHT - MID) * hi)
out = rgb * (1 - wax[..., None]) + col * wax[..., None]
Image.fromarray(np.dstack([np.clip(out, 0, 255), a]).astype(np.uint8), 'RGBA').save('assets/wax-seal.webp', quality=86, alpha_quality=90, method=6)
print('seal recoloured')
