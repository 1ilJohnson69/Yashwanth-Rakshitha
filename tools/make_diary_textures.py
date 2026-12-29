# The diary opening's textures (run from the repository root: python3 tools/make_diary_textures.py [PLATE_PHOTO])
#   leather_c / leather_n / leather_r : a tiling maroon leather (colour, pebbled-grain normal map, roughness)
#   cover_foil   : the cover's gold foil (R: where the foil is; G: when it appears, for the traced reveal)
#                  the couple's monogram (assets/monogram.svg, unchanged) inside a thin double ring like the seal's,
#                  and a double-ruled border with corner flourishes
#   endpaper     : the inside of the cover, deep maroon with fine gold lattice work
#   petal        : a rose petal (colour and alpha), for the 3D petals
#   leafshadow   : soft leaf shadows (a tiling light cookie) that drift over the diary
#   contact      : the soft shadow right under the book
#   plate        : the tabletop under the diary: the photo passed in (graded, its far edges softened like a lens),
#                  or a plain stand-in until it arrives
import numpy as np, cv2, sys, os, re, subprocess, tempfile
from PIL import Image
from scipy.spatial import cKDTree
OUT = 'assets/diary'; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(21)

def save(arr, name, q=88, lossless=False, mode=None):
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode) if not isinstance(arr, Image.Image) else arr
    im.save(f'{OUT}/{name}', quality=q, method=6, lossless=lossless)
    print(name, im.size, os.path.getsize(f'{OUT}/{name}') // 1024, 'KB')

def periodic_noise(n, power, seed):
    """Tileable noise: random phases on a 1/f^power spectrum."""
    r = np.random.default_rng(seed)
    fx = np.fft.fftfreq(n)[:, None]; fy = np.fft.fftfreq(n)[None, :]
    f = np.sqrt(fx * fx + fy * fy); f[0, 0] = 1
    spec = (r.normal(size=(n, n)) + 1j * r.normal(size=(n, n))) / f ** power
    spec[0, 0] = 0
    out = np.real(np.fft.ifft2(spec)); return (out - out.mean()) / out.std()

# ---------- 1. Leather (512 px tile) ----------
N = 512
pts = rng.random((2300, 2)) * N
tiles = np.concatenate([pts + np.array([dx, dy]) * N for dx in (-1, 0, 1) for dy in (-1, 0, 1)])
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
d, _ = cKDTree(tiles).query(np.stack([xx.ravel(), yy.ravel()], 1), k=2)
f1, f2 = d[:, 0].reshape(N, N), d[:, 1].reshape(N, N)
edge = np.clip((f2 - f1) / 3.2, 0, 1); edge = edge * edge * (3 - 2 * edge)          # raised pebbles, creased between
dome = 1 - np.clip(f1 / (f1.mean() * 1.6), 0, 1) ** 2
fine = periodic_noise(N, 0.6, 3)
mott = periodic_noise(N, 1.6, 4)
h = edge * 0.75 + dome * 0.25 + fine * 0.04
hb = cv2.GaussianBlur(np.tile(h, (3, 3)), (0, 0), 0.8)[N:2 * N, N:2 * N]
gx = (np.roll(hb, -1, 1) - np.roll(hb, 1, 1)) * 3.0; gy = (np.roll(hb, -1, 0) - np.roll(hb, 1, 0)) * 3.0
nrm = np.dstack([-gx, gy, np.ones_like(gx)]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
save((nrm * 0.5 + 0.5) * 255, 'leather_n.webp', 90)
base = np.array([88, 15, 26], np.float32)                                          # the seal's deep wine maroon
shade = 0.80 + 0.22 * edge + 0.025 * mott + 0.02 * fine
save(base[None, None, :] * shade[..., None], 'leather_c.webp', 90)
rough = 0.52 - 0.12 * edge * dome + 0.14 * (1 - edge) + 0.03 * mott
save(np.clip(rough, 0, 1) * 255, 'leather_r.webp', 90)

# ---------- 2. The cover's gold foil ----------
CW, CH = 1280, 1792
cx, cy, R1, R2 = 640, 812, 300, 286
mono_svg = open('assets/monogram.svg').read()
mono_g = re.search(r'<g[\s\S]*</g>', mono_svg).group(0).replace('fill="#8e5b93"', 'fill="#fff"')
mono_vb = re.search(r'viewBox="([^"]+)"', mono_svg).group(1)
mh = 410; mw = round(mh * 1270 / 1210)
def svg(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{CW}" height="{CH}" viewBox="0 0 {CW} {CH}">{body}</svg>'
ring = (f'<g fill="none" stroke="#fff"><circle cx="{cx}" cy="{cy}" r="{R1}" stroke-width="7"/>'
        f'<circle cx="{cx}" cy="{cy}" r="{R2}" stroke-width="2.4"/></g>')
mono = f'<svg x="{cx - mw / 2}" y="{cy - mh / 2}" width="{mw}" height="{mh}" viewBox="{mono_vb}">{mono_g}</svg>'
def swap(p):  # mirror a path across the corner's diagonal
    return re.sub(r'(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)', lambda m: f'{m.group(2)} {m.group(1)}', p)
scroll = 'M128 128 C 190 120, 262 136, 312 160 C 350 178, 352 216, 322 222 C 296 227, 286 203, 303 192'
corner = (f'<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">'
          f'<path d="M114 276 L114 114 L276 114" stroke-width="2.2"/>'
          f'<path d="{scroll}" stroke-width="3.2"/><path d="{swap(scroll)}" stroke-width="3.2"/>'
          f'<path d="M134 134 C 162 150, 184 172, 196 196 C 172 184, 150 162, 134 134 Z" fill="#fff" stroke-width="1.5"/>'
          f'<circle cx="334" cy="150" r="5" fill="#fff" stroke="none"/><circle cx="150" cy="334" r="5" fill="#fff" stroke="none"/>'
          f'<path d="M92 82 L102 92 L92 102 L82 92 Z" fill="#fff" stroke="none"/></g>')
mid = (f'<g fill="#fff"><path d="M640 80 L650 92 L640 104 L630 92 Z"/>'
       f'<path d="M600 92 C 612 86, 620 86, 626 92 C 620 98, 612 98, 600 92 Z"/><path d="M680 92 C 668 86, 660 86, 654 92 C 660 98, 668 98, 680 92 Z"/></g>')
border = (f'<g fill="none" stroke="#fff"><rect x="70" y="70" width="{CW - 140}" height="{CH - 140}" stroke-width="5"/>'
          f'<rect x="92" y="92" width="{CW - 184}" height="{CH - 184}" stroke-width="2.2"/></g>'
          + corner + f'<g transform="translate({CW},0) scale(-1,1)">{corner}</g>'
          + f'<g transform="translate(0,{CH}) scale(1,-1)">{corner}</g>' + f'<g transform="translate({CW},{CH}) scale(-1,-1)">{corner}</g>'
          + mid + f'<g transform="translate(0,{CH}) scale(1,-1)">{mid}</g>')
tmp = tempfile.mkdtemp()
jobs = []
for name, body in (('ring', ring), ('mono', mono), ('border', border)):
    open(f'{tmp}/{name}.svg', 'w').write(svg(body)); jobs += [f'{tmp}/{name}.svg', f'{tmp}/{name}.png', str(CW), str(CH)]
subprocess.run(['node', 'tools/rasterize.js'] + jobs, check=True)
lay = {n: np.asarray(Image.open(f'{tmp}/{n}.png').convert('RGBA'))[..., 3].astype(np.float32) / 255 for n in ('ring', 'mono', 'border')}
foil = np.maximum.reduce([lay['ring'], lay['mono'], lay['border']])
reveal = np.ones((CH, CW), np.float32)
Y, X = np.mgrid[0:CH, 0:CW].astype(np.float32)
# the ring draws itself clockwise from the top, the inner line a breath behind
ang = (np.arctan2(X - cx, -(Y - cy)) % (2 * np.pi)) / (2 * np.pi)
rr = np.hypot(X - cx, Y - cy)
reveal = np.where(lay['ring'] > 0.01, 0.02 + 0.25 * ang + np.where(rr < (R1 + R2) / 2, 0.02, 0), reveal)
# the monogram writes itself stroke by stroke: the distance along each shape from its top-left, shape after shape
ms = 2; mk = cv2.resize((lay['mono'] > 0.3).astype(np.uint8), (CW // ms, CH // ms), interpolation=cv2.INTER_AREA)
mk = cv2.dilate(mk, np.ones((3, 3), np.uint8))
n, lab = cv2.connectedComponents(mk)
comps = [(np.argwhere(lab == i)[:, 1].min(), i) for i in range(1, n) if (lab == i).sum() > 40]
comps.sort()
geo = np.full(mk.shape, -1, np.float32); kern = np.ones((3, 3), np.uint8)
span = 0.40 / max(1, len(comps)) * 1.35
for k, (_, i) in enumerate(comps):
    m = (lab == i)
    ys, xs = np.nonzero(m); s = np.argmin(xs + ys)
    front = np.zeros_like(mk); front[ys[s], xs[s]] = 1; seen = front.copy(); dist = np.zeros(mk.shape, np.float32); step = 0
    while front.any():
        step += 1
        nxt = cv2.dilate(front, kern) & m.astype(np.uint8) & (1 - seen)
        dist[nxt > 0] = step; seen |= nxt; front = nxt
    t0 = 0.30 + k * (0.40 - span) / max(1, len(comps) - 1) if len(comps) > 1 else 0.30
    geo[m] = t0 + span * dist[m] / max(1, dist[m].max())
geo_full = cv2.resize(geo, (CW, CH), interpolation=cv2.INTER_NEAREST)
gm = geo_full >= 0
geo_full = cv2.resize(cv2.GaussianBlur(np.where(gm, geo_full, 0), (0, 0), 1.2) / np.maximum(cv2.GaussianBlur(gm.astype(np.float32), (0, 0), 1.2), 1e-3), (CW, CH))
reveal = np.where((lay['mono'] > 0.01) & gm, geo_full, reveal)
# the border traces round from the top centre to the bottom centre, both ways at once
inset = 92
px = np.clip(X, inset, CW - inset); py = np.clip(Y, inset, CH - inset)
per_w, per_h = CW - 2 * inset, CH - 2 * inset
dist_top = np.abs(px - cx) * (py < CH / 2) * 0
s = np.where(Y < cy - (CH - 2 * inset) * 0.0, 0, 0)
# position along the half-perimeter: top half-edge, then the side, then the bottom half-edge
top_d = np.abs(X - cx); side = np.clip(Y - inset, 0, per_h); bot_d = cx - np.abs(X - cx)
near_top = Y < inset + 160; near_bot = Y > CH - inset - 160
half = per_w / 2 + per_h + per_w / 2
pos = np.where(near_top, top_d, np.where(near_bot, per_w / 2 + per_h + bot_d, per_w / 2 + side))
reveal = np.where((lay['border'] > 0.01) & (lay['ring'] <= 0.01) & (lay['mono'] <= 0.01), 0.70 + 0.28 * np.clip(pos / half, 0, 1), reveal)
rgb = np.dstack([foil * 255, np.clip(reveal, 0, 1) * 255, np.zeros_like(foil)])
save(rgb, 'cover_foil.webp', lossless=True)

# ---------- 2b. The cover's finish: stitching, rubbed edges, and the foil's pressed depth ----------
#   R: a stitched border in gold thread; G: where the leather has been rubbed and burnished (edges, corners);
#   B: the foil (and its blind impression) softened, as a height map: the gold is pressed into the leather
DW, DH = 1024, 1434
ss2 = 2; dw, dh = DW * ss2, DH * ss2
st = np.zeros((dh, dw), np.uint8)
ins, rad = 34 * ss2, 26 * ss2
def perim(t_):   # a point at arc-length t_ round a rounded rectangle
    L1, L2 = dw - 2 * ins - 2 * rad, dh - 2 * ins - 2 * rad; q = np.pi * rad / 2
    segs = [L1, q, L2, q, L1, q, L2, q]; tot = sum(segs); t_ %= tot
    corners = [(dw - ins - rad, ins + rad), (dw - ins - rad, dh - ins - rad), (ins + rad, dh - ins - rad), (ins + rad, ins + rad)]
    acc = 0
    for k, sg in enumerate(segs):
        if t_ <= acc + sg:
            u_ = t_ - acc
            if k % 2 == 0:
                side_ = k // 2
                return [(ins + rad + u_, ins), (dw - ins, ins + rad + u_), (dw - ins - rad - u_, dh - ins), (ins, dh - ins - rad - u_)][side_]
            c_ = corners[k // 2]; a_ = -np.pi / 2 + (k // 2) * np.pi / 2 + u_ / rad
            return (c_[0] + rad * np.cos(a_), c_[1] + rad * np.sin(a_))
        acc += sg
    return corners[0]
L1, L2 = dw - 2 * ins - 2 * rad, dh - 2 * ins - 2 * rad; tot = 2 * L1 + 2 * L2 + 2 * np.pi * rad
dash, gap = 9 * ss2, 5 * ss2; t_ = 0.0
while t_ < tot - dash:
    a_, b_ = perim(t_), perim(t_ + dash)
    cv2.line(st, (int(a_[0]), int(a_[1])), (int(b_[0]), int(b_[1])), 255, int(2.4 * ss2), cv2.LINE_AA)
    t_ += dash + gap
stitch = cv2.resize(st, (DW, DH), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
yy6, xx6 = np.mgrid[0:DH, 0:DW].astype(np.float32)
de = np.minimum.reduce([xx6, yy6, DW - 1 - xx6, DH - 1 - yy6])
corner_d = np.minimum.reduce([np.hypot(xx6, yy6), np.hypot(DW - xx6, yy6), np.hypot(xx6, DH - yy6), np.hypot(DW - xx6, DH - yy6)])
wn = cv2.resize(periodic_noise(256, 1.2, 14), (DW, DH)); wn2 = cv2.resize(periodic_noise(512, 0.7, 15), (DW, DH))
wear = np.clip(np.exp(-de / 16) * (0.55 + 0.25 * wn + 0.2 * wn2) + np.exp(-corner_d / 60) * 0.5, 0, 1)
fb = cv2.GaussianBlur(cv2.resize(foil, (DW, DH), interpolation=cv2.INTER_AREA), (0, 0), 1.6)
save(np.dstack([stitch * 255, wear * 255, fb * 255]), 'cover_detail.webp', lossless=True)

# ---------- 3. Endpaper: deep maroon with a fine gold lattice ----------
E = 512
ep = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{E}" height="{E}" viewBox="0 0 {E} {E}"><rect width="{E}" height="{E}" fill="#4E0F1A"/>'
      f'<g stroke="#B48C4C" stroke-opacity=".55" stroke-width="1.6" fill="none">'
      + ''.join(f'<path d="M{x} 0 L{x + 128} 128 L{x} 256 L{x - 128} 128 Z" transform="translate(0,{y})"/>' for x in range(0, E + 129, 128) for y in range(-128, E + 1, 256))
      + ''.join(f'<path d="M{x} 128 L{x + 128} 256 L{x} 384 L{x - 128} 256 Z" transform="translate(64,{y - 128})"/>' for x in range(-64, E + 129, 128) for y in range(0, E + 1, 256)) +
      '</g><g fill="#C9A15A" fill-opacity=".6">'
      + ''.join(f'<circle cx="{x}" cy="{y}" r="5"/><circle cx="{x}" cy="{y - 11}" r="2.6"/><circle cx="{x}" cy="{y + 11}" r="2.6"/><circle cx="{x - 11}" cy="{y}" r="2.6"/><circle cx="{x + 11}" cy="{y}" r="2.6"/>'
                for x in range(0, E + 1, 128) for y in range(0, E + 1, 128)) + '</g></svg>')
open(f'{tmp}/ep.svg', 'w').write(ep)
subprocess.run(['node', 'tools/rasterize.js', f'{tmp}/ep.svg', f'{tmp}/ep.png', str(E), str(E)], check=True)
epa = np.asarray(Image.open(f'{tmp}/ep.png').convert('RGB')).astype(np.float32)
epa *= (0.92 + 0.08 * cv2.resize(periodic_noise(256, 1.4, 9), (E, E)))[..., None]
save(epa, 'endpaper.webp', 88)

# ---------- 4. A rose petal (a drawn stand-in, only until a real one is cut from a photo: see section 7) ----------
if not os.path.exists(f'{OUT}/petal.webp'):
    P = 256
    py_, px_ = np.mgrid[0:P, 0:P].astype(np.float32) / P
    u = (px_ - 0.5) * 2; v = py_ * 2 - 1                                                # v: -1 tip (base) .. 1 top
    width = 0.92 * np.sqrt(np.clip(1 - ((v - 0.25) / 1.25) ** 2, 0, 1)) * (0.55 + 0.45 * (v + 1) / 2)
    top = 1 - 0.10 * np.exp(-(u / 0.18) ** 2) * np.clip(v - 0.7, 0, 1) * 5          # a soft notch at the top
    inside = np.clip((width - np.abs(u)) / 0.05, 0, 1) * np.clip((top - v) / 0.04, 0, 1) * np.clip((v + 0.96) / 0.06, 0, 1)
    inside = cv2.GaussianBlur(inside, (0, 0), 0.9)
    deep = np.array([120, 10, 30], np.float32); edge_c = np.array([196, 46, 72], np.float32); base_c = np.array([226, 186, 150], np.float32)
    t = np.clip((np.abs(u) / np.maximum(width, 1e-3)) ** 1.5 * 0.6 + (v + 1) / 2 * 0.4, 0, 1)
    col = deep * (1 - t[..., None]) + edge_c * t[..., None]
    col = col * (1 - np.clip((-v - 0.7) / 0.3, 0, 1)[..., None] * 0.6) + base_c * np.clip((-v - 0.7) / 0.3, 0, 1)[..., None] * 0.6
    veins = 0.5 + 0.5 * np.sin(np.arctan2(u, v + 1.1) * 46); col *= (0.93 + 0.07 * veins)[..., None]
    col *= (0.95 + 0.05 * cv2.resize(periodic_noise(128, 1.0, 11), (P, P)))[..., None]
    save(np.dstack([col, inside * 255]), 'petal.webp', 90, mode='RGBA')

# ---------- 5. Leaf shadows (a soft, tiling light cookie) ----------
L = 512
ck = np.full((L, L), 255, np.uint8)
def leaf_poly(cx_, cy_, ln, wd, ang_):
    tt = np.linspace(-1, 1, 24)
    xs_ = tt * ln / 2; ys_ = wd / 2 * (1 - tt ** 2) ** 0.8
    poly = np.concatenate([np.stack([xs_, ys_], 1), np.stack([xs_[::-1], -ys_[::-1]], 1)])
    c, s_ = np.cos(ang_), np.sin(ang_)
    return (poly @ np.array([[c, s_], [-s_, c]]) + [cx_, cy_]).astype(np.int32)
for b in range(5):                                                                   # five sprigs of narrow leaves
    bx, by, ba = rng.uniform(0, L), rng.uniform(0, L), rng.uniform(0, np.pi)
    for k in range(9):
        t_ = k * 34; sx = bx + np.cos(ba) * t_; sy = by + np.sin(ba) * t_
        for side_ in (-1, 1):
            a = ba + side_ * rng.uniform(0.5, 0.9)
            p = leaf_poly(sx + np.cos(a) * 34, sy + np.sin(a) * 34, rng.uniform(56, 80), rng.uniform(16, 24), a)
            for dx in (-L, 0, L):
                for dy in (-L, 0, L):
                    cv2.fillPoly(ck, [p + [dx, dy]], 0, cv2.LINE_AA)
    for dx in (-L, 0, L):
        for dy in (-L, 0, L):
            cv2.line(ck, (int(bx + dx), int(by + dy)), (int(bx + np.cos(ba) * 300 + dx), int(by + np.sin(ba) * 300 + dy)), 0, 3, cv2.LINE_AA)
ckf = cv2.GaussianBlur(np.tile(ck.astype(np.float32) / 255, (3, 3)), (0, 0), 9)[L:2 * L, L:2 * L]
save(255 * (0.40 + 0.60 * ckf), 'leafshadow.webp', 85, mode='L')

# ---------- 6. The contact shadow under the book ----------
cs = np.zeros((360, 256), np.float32); cv2.rectangle(cs, (44, 44), (212, 316), 1, -1)
cs = cv2.GaussianBlur(cs, (0, 0), 14) ** 1.3
save(np.dstack([np.zeros_like(cs), np.zeros_like(cs), np.zeros_like(cs), cs * 255]), 'contact.webp', 85, mode='RGBA')

# ---------- 6b. Film grain (a small tile, laid over the scene at low opacity) ----------
gr = cv2.GaussianBlur(np.random.default_rng(8).normal(0, 1, (180, 180)).astype(np.float32), (0, 0), 0.6)
save(128 + gr / gr.std() * 34, 'grain.webp', 80, mode='L')

# ---------- 7. The tabletop ----------
# python3 tools/make_diary_textures.py PHOTO [x,y,r] [petal=x0,y0,x1,y1]
#   x,y,r: a small mark to cover with the wood beside it (or clean it first: tools/remove_sparkle.py)
#   petal=: a box round one rose petal in the photo, cut out for the petals that fall
if len(sys.argv) > 1 and 'petal-only' not in sys.argv:
    im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
    if len(sys.argv) > 2 and not sys.argv[2].startswith('petal='):                   # cover a mark with grain from beside it
        mx, my, mr = [int(v) for v in sys.argv[2].split(',')]
        off = -int(mr * 3.2)                                                          # the grain runs across: borrow from the left
        y0, y1, x0, x1 = my - mr - 8, my + mr + 8, mx - mr - 8, mx + mr + 8
        patch = im[y0:y1, x0 + off:x1 + off].copy()
        patch += im[y0:y1, x0:x1].reshape(-1, 3).mean(0) * 0 + (np.median(im[y0:y1, x0:x1].reshape(-1, 3), 0) - np.median(patch.reshape(-1, 3), 0))
        yy3, xx3 = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        w_ = np.clip((mr + 6 - np.hypot(xx3 - mx, yy3 - my)) / 10, 0, 1)[..., None]
        im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - w_) + patch * w_
    hh, ww = im.shape[:2]
    H2 = min(2000, hh); W2 = round(ww * H2 / hh)
    im = cv2.resize(im, (W2, H2), interpolation=cv2.INTER_AREA)
    lum = im.mean(2, keepdims=True); im = lum + (im - lum) * 0.9                    # a little less saturated, like film
    im = im * np.array([1.03, 1.0, 0.95]) * 0.98                                     # a warm morning grade
    yy2, xx2 = np.mgrid[0:H2, 0:W2].astype(np.float32)
    u_, v_ = xx2 / W2, yy2 / H2
    # the diary sits on the bare wood just above the middle: sharp there, softening outward (more towards the far, upper edge)
    DU, DV = 0.57, 0.43
    r_ = np.clip((np.hypot((u_ - DU) * 1.0, (v_ - DV) * 0.62) - 0.27) / 0.32, 0, 1) * np.where(v_ < DV, 1.0, 0.65)
    soft = cv2.GaussianBlur(im, (0, 0), 6); im = im * (1 - r_[..., None]) + soft * r_[..., None]
    im += np.random.default_rng(5).normal(0, 2.6, im.shape)                         # a fine film grain
    save(im, 'plate.webp', 84)
    print('plate aspect', round(W2 / H2, 4))
# a real petal for the ones that fall, cut from a photo:  python3 tools/make_diary_textures.py PHOTO petal=x0,y0,x1,y1 petal-only
pa_arg = [a for a in sys.argv[2:] if a.startswith('petal=')]
if len(sys.argv) > 1 and pa_arg:
    src = np.asarray(Image.open(sys.argv[1]).convert('RGB'))
    x0p, y0p, x1p, y1p = [int(v) for v in pa_arg[0][6:].split(',')]
    crop = src[y0p:y1p, x0p:x1p]
    hsv = cv2.cvtColor(crop, cv2.COLOR_RGB2HSV)
    # GrabCut from a box round the petal: it is a dark red shape on brown wood
    gcm = np.zeros(crop.shape[:2], np.uint8); bgm_, fgm_ = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(crop.copy(), gcm, (4, 4, crop.shape[1] - 8, crop.shape[0] - 8), bgm_, fgm_, 6, cv2.GC_INIT_WITH_RECT)
    pm = np.isin(gcm, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    n_, lab_, st_, _ = cv2.connectedComponentsWithStats(pm)
    big = 1 + int(np.argmax(st_[1:, 4])); pm = (lab_ == big).astype(np.uint8)
    pm = cv2.morphologyEx(pm, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    cnts, _ = cv2.findContours(pm, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); pm = np.zeros_like(pm); cv2.drawContours(pm, cnts, -1, 1, -1)
    pa = cv2.GaussianBlur(cv2.erode(pm, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.1)
    ys_, xs_ = np.nonzero(pm); bx0, bx1, by0, by1 = xs_.min(), xs_.max(), ys_.min(), ys_.max()
    sq = max(bx1 - bx0, by1 - by0) + 8; cxp, cyp = (bx0 + bx1) // 2, (by0 + by1) // 2
    rgba = np.zeros((sq, sq, 4), np.float32)
    sy0, sx0 = cyp - sq // 2, cxp - sq // 2
    for yy4 in range(sq):
        for xx4 in range(sq):
            yy5, xx5 = sy0 + yy4, sx0 + xx4
            if 0 <= yy5 < crop.shape[0] and 0 <= xx5 < crop.shape[1]:
                rgba[yy4, xx4, :3] = crop[yy5, xx5]; rgba[yy4, xx4, 3] = pa[yy5, xx5] * 255
    save(cv2.resize(rgba, (256, 256), interpolation=cv2.INTER_CUBIC), 'petal.webp', 90, mode='RGBA')
elif not os.path.exists(f'{OUT}/plate.webp'):
    S = 1024; yy2, xx2 = np.mgrid[0:S, 0:S].astype(np.float32)
    wood = 0.5 + 0.5 * np.sin(xx2 / 9 + 6 * cv2.resize(periodic_noise(256, 1.8, 12), (S, S)))
    im = np.array([62, 38, 26], np.float32) * (0.8 + 0.25 * wood)[..., None]
    leaf = (((xx2 - S / 2) / (S * 0.40)) ** 2 + ((yy2 - S / 2) / (S * 0.47)) ** 2) < 1
    vein = 0.9 + 0.1 * np.sin((yy2 - S / 2) / 7 + np.abs(xx2 - S / 2) / 14)
    im = np.where(leaf[..., None], np.array([58, 104, 44], np.float32) * vein[..., None], im)
    save(im, 'plate.webp', 80)
