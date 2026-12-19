# Phone-friendly versions of the paintings (run from the folder that holds src/ and web/):
#  1. light backgrounds become real transparency ("colour to alpha" against white), so no blend
#     modes are needed: Safari shows a white box behind blended images while they fade, and
#     blending costs frames while scrolling
#  2. the diyas painting becomes a frame for "Things to know", in taller versions
#     (its plain middle band repeated) so the text always fits inside
#  3. a sheet of paper with a ragged wet edge, slid off each painting to reveal it
import numpy as np, cv2, sys
from PIL import Image
S, O = 'src', sys.argv[1] if len(sys.argv) > 1 else 'out'

def to_alpha(im, keep_alpha=True):
    """White -> transparent. Exact over white, and the same as 'multiply' over the paper."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    c, a0 = a[..., :3], a[..., 3]
    al = np.clip((1 - c).max(2), 0, 1)
    al = np.clip((al - 0.045) / 0.955, 0, 1)                     # the faint paper grain goes clear
    al = cv2.GaussianBlur(al, (0, 0), 0.6)                         # and the grain left in the alpha is smoothed
    safe = np.maximum(al, 1e-4)[..., None]
    col = np.clip(1 - (1 - c) / safe, 0, 1)
    out = np.dstack([col, al * (a0 if keep_alpha else 1)])
    return Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGBA')

# soft, ragged painted edges (the same as in prep.py)
def noise1d(n,sc,seed):
    r=np.random.default_rng(seed); g=r.random(int(n/sc)+3).astype(np.float32)
    return cv2.resize(g[None,:],(n,1),interpolation=cv2.INTER_CUBIC)[0]
def ragged(img,top,bottom,seed=1):
    a=np.asarray(img.convert('RGB')).astype(np.float32); h,w,_=a.shape
    yy=np.arange(h,dtype=np.float32)[:,None]
    al=np.ones((h,w),np.float32)
    rng=np.random.default_rng(seed)
    for side,d in (('t',top),('b',bottom)):
        if not d: continue
        n=noise1d(w,70,seed)*0.65+noise1d(w,22,seed+5)*0.35
        edge=d*(0.45+0.75*n)          # ragged depth per column
        dist=yy if side=='t' else (h-1-yy)
        t=np.clip(dist/edge[None,:],0,1)
        g=cv2.GaussianBlur(rng.random((h,w)).astype(np.float32),(0,0),7); g=(g-g.mean())/g.std()
        t=np.clip(t+g*0.10*(t<1)*(t>0),0,1)
        al=np.minimum(al,t*t*(3-2*t))
    # pigment pools slightly at the wash edge
    rim=np.clip(1-np.abs(al-0.55)/0.25,0,1)*0.10
    a=a*(1-rim[...,None])
    return Image.fromarray(np.dstack([np.clip(a,0,255),al*255]).astype(np.uint8),'RGBA')

def save(im, name, q=80):
    im.save(f'{O}/{name}.webp', quality=q, alpha_quality=55, method=6)

if __name__ == '__main__':
    import os; os.makedirs(O, exist_ok=True)
    for name in ['ganesha-sm', 'lotus', 'thanks', 'rsvp', 'celebrations'] + [f'arch-{n}' for n in range(6)]:
        save(to_alpha(Image.open(f'web/{name}.webp')), name, 74)
        print('alpha', name)

    # the diyas frame, with its plain middle band repeated n times
    a = np.asarray(Image.open(f'{S}/59.jpg').convert('RGB')).astype(np.float32)
    H = a.shape[0]; B0, B1, X = 660, 940, 40
    band = a[B0:B1]
    for n in range(4):
        parts = [a[:B1]]
        for i in range(n):
            prev = parts[-1]
            nxt = band.copy()
            w = np.linspace(0, 1, X, dtype=np.float32)[:, None, None]
            # blend the first rows of the repeat into the rows that would have followed
            nxt[:X] = a[B1:B1 + X] * (1 - w) + nxt[:X] * w
            parts.append(nxt)
        tail = a[B1:].copy()
        if n:
            w = np.linspace(0, 1, X, dtype=np.float32)[:, None, None]
            tail[:X] = band[-X:] * (1 - w) + tail[:X] * w
        img = np.concatenate(parts + [tail])
        im = Image.fromarray(img.astype(np.uint8)).resize((780, round(img.shape[0] * 780 / 1125)), Image.LANCZOS)
        save(ragged(im, 60, 90, 59 + n), f'things-{n}', 78)
        print('things', n, im.size)

    # the reveal cover: paper with a soft, ragged wet edge along its top
    W, CH, E = 780, 2200, 170
    paper = np.asarray(Image.open('web/paper.jpg').convert('RGB')).astype(np.float32)
    reps = (CH // paper.shape[0] + 1, W // paper.shape[1] + 1, 1)
    tex = np.tile(paper, reps)[:CH, :W]
    rng = np.random.default_rng(4)
    def n1(sc, seed):
        g = np.random.default_rng(seed).random(int(W / sc) + 3).astype(np.float32)
        return cv2.resize(g[None, :], (W, 1), interpolation=cv2.INTER_CUBIC)[0]
    edge = E * (0.35 + 0.45 * n1(90, 1) + 0.2 * n1(24, 2))
    yy = np.arange(CH, dtype=np.float32)[:, None]
    t = np.clip((yy - (E - edge[None, :])) / (edge[None, :] * 0.75 + 1), 0, 1)
    blot = cv2.GaussianBlur(rng.random((CH, W)).astype(np.float32), (0, 0), 9); blot = (blot - blot.mean()) / blot.std()
    t = np.clip(t + blot * 0.08 * (t > 0) * (t < 1), 0, 1)
    al = t * t * (3 - 2 * t)
    Image.fromarray(np.dstack([tex, al * 255]).astype(np.uint8), 'RGBA').save(f'{O}/cover.webp', quality=70, alpha_quality=70, method=6)
    print('cover')
