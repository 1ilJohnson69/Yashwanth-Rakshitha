# The client's watercolour illustrations, each laid onto the page's paper (run from the repository root):
#   python3 tools/prep_illustrations.py SRC
# SRC holds collage.png (left: the gopuram by its tank; right: the peacock deepam), bell.png (the temple courtyard
# with its bell), pooja.png (the Satyanarayana pooja) and nadaswaram.png (the nadaswaram and mridangam).
# Each painting's white paper is made transparent, so the painting sits on the site's own paper with its own
# watercolour edges; where the artist's picture is cut off straight, a ragged watercolour edge is painted in.
import numpy as np, cv2, sys
from PIL import Image
SRC = sys.argv[1]; P = 'assets/paint'

def load(name):
    return np.asarray(Image.open(f'{SRC}/{name}').convert('RGB')).astype(np.float32)

def paper_of(im, boxes):
    """The paper's colour: the median of the bright, unpainted pixels in the given (x0, y0, x1, y1) boxes."""
    px = np.concatenate([im[y0:y1, x0:x1].reshape(-1, 3) for x0, y0, x1, y1 in boxes])
    px = px[(px.min(1) > 200) & (px.max(1) - px.min(1) < 30)]
    return np.median(px, 0)

def lay_on_paper(im, paper):
    """Colour-to-alpha against the paper: what is left is the paint alone, as if painted on the page."""
    c = np.clip(im / paper, 0, 1)
    al = np.clip((1 - c).max(2), 0, 1); al = np.clip((al - 0.05) / 0.95, 0, 1); al = cv2.GaussianBlur(al, (0, 0), 0.8)   # the paper's grain is left out
    col = np.clip(1 - (1 - c) / np.maximum(al, 1e-4)[..., None], 0, 1)
    return col * 255, al

def noise1d(n, sc, seed):
    g = np.random.default_rng(seed).random(int(n / sc) + 3).astype(np.float32)
    return cv2.resize(g[None, :], (n, 1), interpolation=cv2.INTER_CUBIC)[0]

def ragged_edges(h, w, depth, seed):
    """An alpha that dissolves the given sides ({'t': px, 'b': px, 'l': px, 'r': px}) with an irregular watercolour edge."""
    al = np.ones((h, w), np.float32)
    blot = cv2.GaussianBlur(np.random.default_rng(seed).random((h, w)).astype(np.float32), (0, 0), 7); blot = (blot - blot.mean()) / blot.std()
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    for k, (side, d) in enumerate(depth.items()):
        if side in 'tb':
            n = noise1d(w, 70, seed + k) * 0.65 + noise1d(w, 22, seed + k + 9) * 0.35; edge = d * (0.5 + 0.7 * n)[None, :]
            dist = yy if side == 't' else (h - 1 - yy)
        else:
            n = noise1d(h, 70, seed + k) * 0.65 + noise1d(h, 22, seed + k + 9) * 0.35; edge = d * (0.5 + 0.7 * n)[:, None]
            dist = xx if side == 'l' else (w - 1 - xx)
        t = np.clip(dist / edge, 0, 1); t = np.clip(t + blot * 0.10 * (t < 1) * (t > 0), 0, 1)
        al = np.minimum(al, t * t * (3 - 2 * t))
    return al

def crisp(rgb, amount=0.25, sigma=1.0):
    bl = cv2.GaussianBlur(rgb, (0, 0), sigma)
    return np.clip(rgb * (1 + amount) - bl * amount, 0, 255)

def smooth(rgb, sigma=0.45):
    """Takes the paper's fine grain out of the paint (it costs a lot to store and is not missed on a phone)."""
    return cv2.GaussianBlur(rgb, (0, 0), sigma)

def save(rgb, al, path, w=None, q=82, aq=90):
    rgba = np.dstack([rgb, al * 255]).astype(np.float32)
    if w and w != rgba.shape[1]:
        h = round(rgba.shape[0] * w / rgba.shape[1])
        interp = cv2.INTER_AREA if w < rgba.shape[1] else cv2.INTER_LANCZOS4
        # resize colour weighted by alpha, so transparent pixels do not bleed their colour into the edges
        pm = cv2.resize(rgba[..., :3] * rgba[..., 3:] / 255, (w, h), interpolation=interp)
        a = np.clip(cv2.resize(rgba[..., 3], (w, h), interpolation=interp), 0, 255)
        rgba = np.dstack([pm * 255 / np.maximum(a, 1)[..., None], a])
    Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), 'RGBA').save(path, quality=q, alpha_quality=aq, method=6)
    return rgba.shape[1], rgba.shape[0]

def pen_strokes(rgb, al, path, keep=700):
    """The pen lines of a painting, as SVG paths drawn in three passes (the longest first), for the drawn-on reveal."""
    h, w = rgb.shape[:2]
    over = rgb * al[..., None] + 255 * (1 - al[..., None])
    g = cv2.cvtColor(over.astype(np.uint8), cv2.COLOR_RGB2GRAY)
    e = cv2.Canny(cv2.GaussianBlur(g, (0, 0), 1.4), 55, 140)
    cs, _ = cv2.findContours(e, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    strokes = []
    for ct in cs:
        L = cv2.arcLength(ct, False)
        if L < 30: continue
        pts = cv2.approxPolyDP(ct, 1.0, False)[:, 0, :]
        strokes.append((L, pts[: max(2, (len(pts) + 1) // 2)]))
    strokes.sort(key=lambda s: -s[0]); strokes = strokes[:keep]
    n = len(strokes); groups = [strokes[:int(n * .12)], strokes[int(n * .12):int(n * .4)], strokes[int(n * .4):]]
    paths = ''.join(f'<path class="p{i + 1}" pathLength="1" d="' + ''.join('M' + ' '.join(f'{x},{y}' for x, y in p) for _, p in sorted(grp, key=lambda s: s[1][:, 1].mean())) + '"/>'
                    for i, grp in enumerate(groups))
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" class="draw" aria-hidden="true">'
           '<g fill="none" stroke="#3A281C" stroke-linecap="round" stroke-linejoin="round">' + paths + '</g></svg>')
    open(path, 'w').write(svg)
    return n, len(svg) // 1024

def warm_spots(rgb, box):
    """Centres of the brightest warm (flame-coloured) spots inside box (x0, y0, x1, y1)."""
    x0, y0, x1, y1 = box; r, g, b = [rgb[y0:y1, x0:x1, i] for i in range(3)]
    m = ((r > 235) & (g > 190) & (b < 170)).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    return sorted([(round(cen[i][0] + x0, 1), round(cen[i][1] + y0, 1), int(st[i][4])) for i in range(1, n) if st[i][4] >= 6], key=lambda s: -s[2])

collage = load('collage.png')

# 1. The landing: the gopuram by its tank, in two aligned layers, the tower centred on the screen.
#    landing-bg: the whole painting; landing-fg: the tower and all in front of it, laid over the words,
#    so the names can rise from behind the tower.
L = collage[:, 59:765]                                                    # 706 x 1024, the tower's axis in the middle
paper = paper_of(collage, [(0, 0, 40, 40), (0, 980, 40, 1024), (300, 0, 420, 24)])
rgb, al = lay_on_paper(L, paper)
h, w = al.shape
al = al * ragged_edges(h, w, {'l': 26, 'r': 34}, 11)                     # the cut right side dissolves like the painted left one
poly = np.array([(240, 58), (470, 58), (474, 150), (494, 200), (504, 250), (514, 300), (524, 350), (544, 400), (559, 450), (564, 500),
                 (584, 550), (604, 600), (606, 790), (104, 790), (104, 600), (118, 550), (131, 500), (144, 450), (156, 400), (174, 350),
                 (191, 300), (201, 250), (211, 200), (232, 150)], np.int32)
inside = np.zeros((h, w), np.uint8); cv2.fillPoly(inside, [poly], 1)
gc = np.full((h, w), cv2.GC_BGD, np.uint8)
gc[cv2.dilate(inside, np.ones((25, 25), np.uint8)) > 0] = cv2.GC_PR_BGD
gc[inside > 0] = cv2.GC_PR_FGD
gc[cv2.erode(inside, np.ones((21, 21), np.uint8)) > 0] = cv2.GC_FGD
gc[770:] = cv2.GC_FGD                                                     # the steps, the lamps, the tank: all in front
bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
cv2.grabCut(L.astype(np.uint8), gc, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
fg = np.isin(gc, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
keep = np.zeros_like(fg)
for i in range(1, n):
    if st[i][4] > 1500: keep[lab == i] = 1
fg_a = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 0.9); fg_a[790:] = 1
fg_a *= np.clip((900 - np.arange(h, dtype=np.float32)) / 40, 0, 1)[:, None]   # the words never sink below the steps: the tank is the back layer's alone
W2 = 720
bw, bh = save(rgb, al, f'{P}/landing-bg.webp', W2, 74, 70)
save(rgb, al * fg_a, f'{P}/landing-fg.webp', W2, 74, 70)
s = W2 / w
top = np.where(keep.any(1))[0][0]
print(f'landing {bw}x{bh}: tower top {top * s / bh:.4f}, cornice {600 * s / bh:.4f}')
for x, y, a in warm_spots(L, (230, 640, 480, 760))[:5]:
    print(f'  lamp {x * s / bw * 100:.1f}% {y * s / bh * 100:.1f}%  ({a}px)')

# 2. Things to know: the peacock deepam before the carved door; the door, cut off at the top, fades out softly
R = collage[:, 772:1536]
paper = paper_of(collage, [(772, 990, 830, 1024), (1490, 0, 1536, 60), (1490, 980, 1536, 1024), (772, 0, 800, 30)])
rgb, al = lay_on_paper(R, paper)
h, w = al.shape
al = al * ragged_edges(h, w, {'t': 70}, 21)
tw, th = save(smooth(rgb), al, f'{P}/things.webp', 780, 72, 60)
for x, y, a in warm_spots(R, (400, 250, 650, 420))[:3]:
    print(f'things {tw}x{th}: flame {x / w * 100:.1f}% {y / h * 100:.1f}%  ({a}px)')

# 3. The countdown: the temple courtyard with its bell
B = load('bell.png')
paper = paper_of(B, [(0, 0, 30, 30), (911, 0, 941, 30), (0, 1642, 30, 1672), (911, 1642, 941, 1672)])
rgb, al = lay_on_paper(B, paper)
print('countdown', save(smooth(rgb), al, f'{P}/countdown.webp', 780, 70, 60))

# 4. The vratham: the Satyanarayana pooja, its garlands cut off at the top fading out; with its pen lines
V = load('pooja.png')
paper = paper_of(V, [(0, 1060, 40, 1105), (1383, 1060, 1423, 1105), (0, 500, 20, 600), (1403, 500, 1423, 600)])
rgb, al = lay_on_paper(V, paper)
h, w = al.shape
al = al * ragged_edges(h, w, {'t': 60}, 31)
vw = 780; vh = round(h * vw / w)
save(smooth(rgb, 0.35), al, f'{P}/vratham.webp', vw, 74, 60)
small = cv2.resize(rgb, (vw, vh), interpolation=cv2.INTER_AREA); sa = cv2.resize(al, (vw, vh), interpolation=cv2.INTER_AREA)
print('vratham', (vw, vh), 'strokes', pen_strokes(small, sa, f'{P}/vratham-sketch.svg', 650))

# 5. RSVP: the nadaswaram and mridangam (the microphone left out), dissolving into the paper on every side,
#    and a sepia print of it for the reveal (it develops into colour)
N = load('nadaswaram.png')[:, 420:1465]
paper = paper_of(load('nadaswaram.png'), [(0, 0, 60, 40), (1612, 0, 1672, 40), (1612, 900, 1672, 941), (600, 915, 900, 941)])
rgb, al = lay_on_paper(N, paper)
h, w = al.shape
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
blot = cv2.GaussianBlur(np.random.default_rng(41).random((h, w)).astype(np.float32), (0, 0), 30); blot = (blot - blot.mean()) / blot.std()
def side(d, depth): return np.clip(d / depth + blot * 0.11, 0, 1)
e = np.minimum.reduce([side(xx, w * 0.08), side(w - 1 - xx, w * 0.08), side(yy, h * 0.11), side(h - 1 - yy, h * 0.10)])
corner = np.clip(1 - np.clip(np.hypot((xx / w - 0.5) / 0.62, (yy / h - 0.5) / 0.66) - 0.62, 0, 1) * 2.2, 0, 1)
al = al * cv2.GaussianBlur((e * e * (3 - 2 * e)) * corner, (0, 0), 2.5)
rgb = smooth(rgb)
print('rsvp', save(rgb, al, f'{P}/rsvp.webp', 780, 72, 90))
g = rgb.mean(2, keepdims=True)
sep = np.clip(g * np.array([1.07, 0.95, 0.78], np.float32) + np.array([14, 6, -6], np.float32), 0, 255)
save(sep, al, f'{P}/rsvp-sepia.webp', 780, 62, 90)

# 6. The farewell: the closing words on the paper, the painting below them, revealed by running paint
#    (tower.png, the family's home in Visakhapatnam; palace.png, the lake palaces, was used before it)
import os
if os.path.exists(f'{SRC}/tower.png'):
    F = load('tower.png')
    paper = paper_of(F, [(0, 0, 60, 60), (1026, 0, 1086, 60), (0, 1388, 60, 1448), (1026, 1388, 1086, 1448)])
    rgb, al = lay_on_paper(F, paper)
    print('finale', save(smooth(rgb, 0.4), al, f'{P}/finale.webp', 780, 72, 60))
elif os.path.exists(f'{SRC}/palace.png'):
    F = load('palace.png')
    paper = paper_of(F, [(0, 0, 60, 60), (881, 0, 941, 60), (300, 0, 640, 40), (0, 1611, 40, 1671)])
    rgb, al = lay_on_paper(F, paper)
    print('finale', save(smooth(rgb, 0.4), al, f'{P}/finale.webp', 780, 72, 60))

# 7. Behind the seal: the Vizag coast (Kailasagiri, the shipwreck at Tenneti), its paper melting into the page
if os.path.exists(f'{SRC}/coast.png'):
    C = load('coast.png')
    paper = paper_of(C, [(0, 0, 40, 40), (1082, 0, 1122, 40), (0, 470, 20, 520), (1102, 400, 1122, 460)])
    rgb, al = lay_on_paper(C, paper)
    # the seal's screen is plain paper (#F8F3E9), so the painting is laid onto it here and stored without
    # transparency: it looks the same and is a third of the size, which matters for the first thing a guest sees
    on = smooth(rgb, 0.4) * al[..., None] + np.array([248, 243, 233], np.float32) * (1 - al[..., None])
    Image.fromarray(np.clip(on, 0, 255).astype(np.uint8)).save('assets/gate-vizag.webp', quality=72, method=6)
    print('gate', on.shape[1::-1])

# 8. The paint running down over the farewell: two edges of paper (the page's own texture) with drips cut out of
#    them. Each slides down off the painting: the first leaves a pale wash, the second the full colour.
def drip_edge(seed, n_drips, path):
    W, EH = 780, 420
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:EH, 0:W].astype(np.float32)
    front = 70 + 22 * (noise1d(W, 90, seed) - 0.5) + 8 * (noise1d(W, 25, seed + 1) - 0.5)
    clear = (yy < front[None, :]).astype(np.float32)                    # above the front: the paint has run past
    xs = np.sort(rng.uniform(18, W - 18, n_drips))
    for x in xs:
        w = rng.uniform(7, 22); L = rng.uniform(50, 310) if rng.random() < 0.7 else rng.uniform(20, 60)
        x0 = int(x); y0 = front[min(W - 1, max(0, x0))] - 4
        sway = rng.uniform(-6, 6)
        t = np.clip((yy - y0) / L, 0, 1)
        cx = x + sway * t * t
        half = w / 2 * (1 - 0.35 * t)                                    # the drip thins as it runs...
        body = ((yy >= y0) & (yy <= y0 + L) & (np.abs(xx - cx) <= half)).astype(np.float32)
        r = w * 0.62                                                      # ...and gathers into a bead at its end
        bead = (((xx - (x + sway)) ** 2 + (yy - (y0 + L)) ** 2) <= r * r).astype(np.float32)
        neck = ((yy >= y0 - 10) & (yy <= y0 + 14) & (np.abs(xx - x) <= w * (0.5 + 0.6 * np.clip((y0 + 14 - yy) / 24, 0, 1)))).astype(np.float32)
        clear = np.maximum.reduce([clear, body, bead, neck])
    clear = cv2.GaussianBlur(cv2.morphologyEx(clear, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), (0, 0), 1.1)
    cover = 1 - np.clip(clear, 0, 1)
    tile = np.asarray(Image.open('assets/paint/paper.jpg').convert('RGB')).astype(np.float32)
    tile = cv2.resize(tile, (512, 512), interpolation=cv2.INTER_LINEAR)  # shown at half size, like the page's paper
    tex = np.tile(tile, (EH // 512 + 1, W // 512 + 2, 1))[:EH, :W]
    # a wet tide line: the paper darkens a little right at the paint's edge
    d = cv2.distanceTransform((cover > 0.5).astype(np.uint8), cv2.DIST_L2, 3)
    tide = np.clip(1 - d / 7, 0, 1) * (cover > 0.02)
    col = tex * (1 - 0.075 * tide[..., None]) + np.array([-3, -1, 4], np.float32) * tide[..., None]
    Image.fromarray(np.dstack([np.clip(col, 0, 255), cover * 255]).astype(np.uint8), 'RGBA').save(path, quality=84, alpha_quality=90, method=6)
    return path

if os.path.exists(f'{SRC}/tower.png'):
    print(drip_edge(5, 17, f'{P}/drip-1.webp'), drip_edge(9, 13, f'{P}/drip-2.webp'))

# 9. The couple's watercolour portrait, for the RSVP form
if os.path.exists(f'{SRC}/couple-watercolour.png'):
    cp = Image.open(f'{SRC}/couple-watercolour.png').convert('RGB')
    cp = cp.resize((760, round(cp.size[1] * 760 / cp.size[0])), Image.LANCZOS)
    cp.save('assets/photos/couple-portrait.jpg', quality=86, optimize=True, progressive=True)
    print('portrait', cp.size)
