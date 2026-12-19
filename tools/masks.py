# Animation masks (watercolour bloom, brush wash) and ink line-art layers for the sketch reveal.
import numpy as np, cv2
from PIL import Image
O='web'
def fbm(h,w,base,seed,oct=5):
    s=np.zeros((h,w),np.float32); amp=1; tot=0
    for o in range(oct):
        r=np.random.default_rng(seed+o); sc=base/(2**o)
        g=r.random((int(h/sc)+3,int(w/sc)+3)).astype(np.float32)
        s+=amp*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); tot+=amp; amp*=.5
    return s/tot
# 1. bloom: a ragged watercolour blot, opaque centre, transparent outside
N=512; yy,xx=np.mgrid[0:N,0:N].astype(np.float32)/N-0.5
r=np.sqrt(xx**2+yy**2)/0.5
n=fbm(N,N,90,21)
v=1-r+(n-0.5)*0.55
a=np.clip((v-0.25)/0.10,0,1)
a=a*(0.9+0.1*fbm(N,N,12,5))
Image.fromarray((np.dstack([np.full((N,N,3),255,np.float32),a*255])).astype(np.uint8),'RGBA').save(f'{O}/m-bloom.png')
# 2. wash: opaque top, a ragged wet edge in the middle, transparent bottom (slides down)
W,H=512,1024; y=np.linspace(0,1,H,dtype=np.float32)[:,None]*np.ones((1,W),np.float32)
edge=0.5+(fbm(1,W,40,8,4)[0][None,:]-0.5)*0.10
t=np.clip((edge-y)/0.06+0.5,0,1)
t=np.clip(t+(fbm(H,W,30,9)-0.5)*0.25*(t>0)*(t<1),0,1)
Image.fromarray((np.dstack([np.full((H,W,3),255,np.float32),t*255])).astype(np.uint8),'RGBA').save(f'{O}/m-wash.png')
# 3. ink line art
def lines(src,dst,w,k=1.4,thr=10):
    im=Image.open(src).convert('RGB'); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    g=cv2.cvtColor(np.asarray(im),cv2.COLOR_RGB2GRAY).astype(np.float32)
    dog=cv2.GaussianBlur(g,(0,0),k*1.6)-cv2.GaussianBlur(g,(0,0),k)
    ink=np.clip((dog-2)/thr,0,1)
    ink=cv2.GaussianBlur(ink,(0,0),0.6)
    col=np.zeros((*ink.shape,3),np.float32); col[:]=(58,40,28)
    Image.fromarray(np.dstack([col,ink*235]).astype(np.uint8),'RGBA').save(dst,quality=80)
lines('web/kadapa.webp',f'{O}/kadapa-lines.webp',780,1.2,9)
lines('web/arch.webp',f'{O}/arch-lines.webp',735,1.1,9)
lines('web/temple.webp',f'{O}/temple-lines.webp',720,1.1,9)
print('ok')
