# A soft band of mist (warm white, transparent edges) that tiles left-to-right, for section seams.
import numpy as np, cv2
from PIL import Image
W,H=1600,320
def wrapnoise(sx,sy,seed):
    r=np.random.default_rng(seed); g=r.random((int(H/sy)+3,int(W/sx))).astype(np.float32)
    g=np.concatenate([g,g[:,:3]],1)              # wrap horizontally
    big=cv2.resize(g,(W+int(3*W/(W/sx)),H),interpolation=cv2.INTER_CUBIC)
    return big[:,:W]
def fbm(sx,sy,seed,o=5):
    s=0; a=1; t=0
    for i in range(o):
        s=s+a*wrapnoise(max(4,sx/2**i),max(4,sy/2**i),seed+i); t+=a; a*=.5
    return s/t
y=np.linspace(-1,1,H,dtype=np.float32)[:,None]
env=np.exp(-(y/0.42)**2)                         # thickest along the seam
n=fbm(320,90,5); n2=fbm(140,50,17)
a=np.clip((n*0.75+n2*0.45)-0.42,0,1)/0.5
a=np.clip(a,0,1)**1.3*env*0.9
a=a+env*0.22                                     # a thin even haze through the middle
a=np.clip(a,0,1)
a=cv2.GaussianBlur(a,(0,0),3)
rgb=np.zeros((H,W,3),np.float32); rgb[:]=(253,249,240)
Image.fromarray(np.dstack([rgb,a*255]).astype(np.uint8),'RGBA').save('web/mist.webp',quality=82)
bg=Image.new('RGBA',(W,H),(40,50,80,255)); bg.alpha_composite(Image.open('web/mist.webp')); bg.convert('RGB').resize((800,160)).save('mist_prev.jpg')
print('ok')
