"""Prepare the generated Kalamkari artwork for the site.

  python3 tools/prepare-art.py SRC_DIR assets/art

For every SRC_DIR/<name>.(webp|png|jpg) listed in SIZES:
 1. removes the image generator's small sparkle mark (reverse alpha blending, using the mark's own
    shape measured on a plain-background image of the same size),
 2. removes the flat magenta background (and the magenta tint from soft edges),
 3. trims to the artwork, resizes, and saves a WebP with transparency.
"""
import sys, os, glob
import numpy as np
import cv2
from PIL import Image

SIZES = {  # name: (box, long-side px)
    'L1-gopuram': 1500, 'L1b-gopuram-open': 1500, 'L2-sun': 1000, 'L3-lamp': 900, 'L4-toranam': 1600,
    'B1-emblem': 1200, 'F1-niche-frame': 1200,
    'R1-jeelakarra-bellam': 1000, 'R2-mangalya-dharana': 1000, 'R3-talambralu': 1000, 'R4-saptapadi': 1000, 'R5-arundhati': 1000,
    'C1-kalasam': 900, 'E1-reception-kadapa': 1400, 'E2-wedding': 1400, 'E3-vratham': 1400, 'E4-reception-vizag': 1400,
    'S1-deepa-stambham': 1000,
}

def load(p):
    return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)

def bg_colour(a):
    c = np.concatenate([a[:24, :24].reshape(-1, 3), a[:24, -24:].reshape(-1, 3), a[-24:, :24].reshape(-1, 3)])
    return np.median(c, 0)

def star_box(w, h):
    m = min(w, h); s = round(0.066 * m); off = round(0.1343 * m)
    return w - off - s, h - off - s, s

def star_alpha(a):
    """The mark's opacity, measured where it sits on plain background (white blended over magenta)."""
    h, w, _ = a.shape; x, y, s = star_box(w, h); pad = max(4, s // 6)
    bg = bg_colour(a); win = a[y - pad:y + s + pad, x - pad:x + s + pad]
    al = np.clip((win[..., 1] - bg[1]) / (255 - bg[1]), 0, 0.95)
    al[al < 0.015] = 0
    return al, (x - pad, y - pad)

def unstar(a, al, at):
    x, y = at; hh, ww = al.shape
    win = a[y:y + hh, x:x + ww]
    k = al[..., None]
    a[y:y + hh, x:x + ww] = np.clip((win - k * 255) / (1 - k), 0, 255)
    return a

def key(a):
    bg = bg_colour(a)
    mbg = min(bg[0], bg[2]) - bg[1]
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    hi, lo = 0.72 * mbg, 0.36 * mbg
    alpha = np.clip((hi - m) / (hi - lo), 0, 1)
    # tidy: drop faint specks, soften the edge by one pixel
    alpha[alpha < 0.06] = 0
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0.6)
    # take the magenta back out of soft edges: colour = (observed - (1 - a) * bg) / a
    k = np.clip(alpha, 0.05, 1)[..., None]
    rgb = np.clip((a - (1 - k) * bg) / k, 0, 255)
    return rgb, alpha

def main(src, out):
    os.makedirs(out, exist_ok=True)
    files = {os.path.splitext(os.path.basename(p))[0]: p for p in glob.glob(os.path.join(src, '*')) if p.lower().endswith(('.webp', '.png', '.jpg', '.jpeg'))}
    # the mark is the same glyph at every size: measure it once, on plain background, then scale it
    master = None
    for name in ['C1-kalasam', 'S1-deepa-stambham', 'E3-vratham']:
        if name in files:
            master, _ = star_alpha(load(files[name])); break
    def mark_for(w, h):
        x, y, s = star_box(w, h); pad = max(4, s // 6); size = s + 2 * pad
        return cv2.resize(master, (size, size), interpolation=cv2.INTER_LINEAR), (x - pad, y - pad)
    for name, p in sorted(files.items()):
        if name not in SIZES: print('skip', name); continue
        a = load(p); h, w, _ = a.shape
        if master is not None:
            al, at = mark_for(w, h)
            a = unstar(a, al, at)
        rgb, alpha = key(a)
        ys, xs = np.where(alpha > 0.08)
        pad = 10
        x0, y0 = max(0, xs.min() - pad), max(0, ys.min() - pad)
        x1, y1 = min(w, xs.max() + pad + 1), min(h, ys.max() + pad + 1)
        rgba = np.dstack([rgb, alpha * 255])[y0:y1, x0:x1].astype(np.uint8)
        im = Image.fromarray(rgba, 'RGBA')
        L = SIZES[name]; sc = L / max(im.size)
        if sc < 1: im = im.resize((round(im.size[0] * sc), round(im.size[1] * sc)), Image.LANCZOS)
        dst = os.path.join(out, name + '.webp')
        im.save(dst, 'WEBP', quality=76, method=6, alpha_quality=85)
        print(f'{name:24s} {im.size[0]}x{im.size[1]}  {os.path.getsize(dst) // 1024} KB')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
