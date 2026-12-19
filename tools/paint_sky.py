# Paints a watercolour cloudy blue sky (portrait), fading to paper at the foot.
import numpy as np, cv2, sys
from PIL import Image
rng=np.random.default_rng(7)
W,H=900,1950
def noise(sc,seed,ax=1.0):
    r=np.random.default_rng(seed)
    g=r.random((max(2,int(H/sc))+2,max(2,int(W/(sc*ax)))+2)).astype(np.float32)
    return cv2.resize(g,(W,H),interpolation=cv2.INTER_CUBIC)
def fbm(base,seed,oct=5,ax=1.0):
    s=np.zeros((H,W),np.float32); amp=1; tot=0
    for o in range(oct):
        s+=amp*noise(base/(2**o),seed+o,ax); tot+=amp; amp*=.5
    return s/tot
y=np.linspace(0,1,H,dtype=np.float32)[:,None]*np.ones((1,W),np.float32)
paper=np.array([248,243,233],np.float32)
top=np.array([92,146,206],np.float32); mid=np.array([150,192,230],np.float32); low=np.array([214,232,244],np.float32)
t1=np.clip(y/0.5,0,1)[...,None]; t2=np.clip((y-0.5)/0.32,0,1)[...,None]
sky=top*(1-t1)+mid*t1; sky=sky*(1-t2)+low*t2
# watercolour unevenness in the blue
wash=fbm(260,3)-0.5; sky=sky*(1+0.10*wash[...,None])
# clouds: unpainted paper, in drifting bands
c=fbm(150,11,6,ax=2.6)
band=(0.30*np.exp(-((y-0.16)/0.05)**2)+0.45*np.exp(-((y-0.40)/0.06)**2)+0.95*np.exp(-((y-0.66)/0.10)**2))
cm=np.clip((c+band*0.55-0.80)/0.22,0,1)*0.94
cm=cm*cm*(3-2*cm)
# soft blue-grey undersides
sh=np.clip(cm-np.roll(cm,-26,axis=0),0,1)
cloud=paper*0.985
out=sky*(1-cm[...,None])+cloud*cm[...,None]
out=out*(1-0.10*sh[...,None])+np.array([150,165,190],np.float32)*0.10*sh[...,None]
# pigment pooling: darker rim where blue meets cloud
edge=np.clip(cv2.GaussianBlur(cm,(0,0),3)-cm,0,1)
out=out*(1-1.4*edge[...,None]*np.array([0.30,0.22,0.12]))
# fade to paper at the bottom (the temple stands on the page)
f=np.clip((y-0.80)/0.18,0,1); f=f*f*(3-2*f)
out=out*(1-f[...,None])+paper*f[...,None]
# paper grain
g=(rng.random((H,W)).astype(np.float32)-0.5)
g=cv2.GaussianBlur(g,(0,0),0.8)*14+(fbm(18,40,2)-0.5)*6
out=out+g[...,None]
Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(sys.argv[1],quality=86)
