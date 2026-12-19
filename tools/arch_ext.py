# Makes taller versions of the painted arch by adding more pillar panels (the dancer panel,
# alternately mirrored) so the doorway can hold the blessing and both family photos.
import numpy as np, cv2, json, sys
from PIL import Image
src=sys.argv[1]; out=sys.argv[2]
a=np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
b=np.concatenate([a[:6].reshape(-1,3),a[-6:].reshape(-1,3)]); a=np.clip(a*255/np.median(b,0),0,255)
H,W,_=a.shape  # 985 x 735
CUT=694; B0,B1=546,694; S0=590; CL,CR=92,643
def band(i):
    t=a[B0:B1].copy(); n=B1-B0
    t[:,:CL]=a[S0:S0+n,:CL]; t[:,CR:]=a[S0:S0+n,CR:]
    return t[:,::-1] if i%2==0 else t
info={}
for n in range(0,9):
    segs=[a[:CUT]]+[band(i) for i in range(n)]+[a[CUT:]]
    img=np.concatenate(segs)
    # soften the jumps in the column pattern at each seam
    y=CUT
    seams=[CUT+(B1-B0)*i for i in range(n+1)]
    for s in seams:
        for cols in (slice(0,CL),slice(CR,W)):
            r=img[s-8:s+8,cols]; img[s-8:s+8,cols]=cv2.GaussianBlur(r,(1,9),0,sigmaY=2.5).reshape(r.shape)
    im=Image.fromarray(img.astype(np.uint8))
    im.save(f'{out}/arch-tall-{n}.webp',quality=78,method=6)
    info[n]={'h':img.shape[0],'top':414,'bottom':886+(B1-B0)*n}
print(json.dumps(info))
