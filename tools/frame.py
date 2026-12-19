# A painted photo frame (9-slice) cut from the arch's own outer border: the floral vine and the teal rope band.
import numpy as np
from PIL import Image
a=np.asarray(Image.open('src/61.jpg').convert('RGB')).astype(np.float32)
b=np.concatenate([a[:6].reshape(-1,3),a[-6:].reshape(-1,3)]); a=np.clip(a*255/np.median(b,0),0,255).astype(np.uint8)
O,C,L=34,59,240     # border starts at 34px, corner/band thickness 62px, edge sample length
corner=a[O:O+C,O:O+C]
X=40  # crossfade so each edge tiles without a visible seam
def loop(strip,axis):
    s=strip.astype(np.float32); n=s.shape[axis]-X
    head=np.take(s,range(X),axis); tail=np.take(s,range(n,n+X),axis)
    w=np.linspace(0,1,X,dtype=np.float32); w=w[None,:,None] if axis==1 else w[:,None,None]
    out=np.take(s,range(n),axis).copy()
    if axis==1: out[:,:X]=tail*(1-w)+head*w
    else: out[:X]=tail*(1-w)+head*w
    return out.astype(np.uint8)
top=loop(a[O:O+C,O+C+20:O+C+20+L+X],1); left=loop(a[O+C+20:O+C+20+L+X,O:O+C],0)
S=C*2+L; im=np.zeros((S,S,4),np.uint8)
def put(arr,y,x): im[y:y+arr.shape[0],x:x+arr.shape[1],:3]=arr; im[y:y+arr.shape[0],x:x+arr.shape[1],3]=255
put(corner,0,0); put(corner[:,::-1],0,C+L); put(corner[::-1],C+L,0); put(corner[::-1,::-1],C+L,C+L)
put(top,0,C); put(top[::-1],C+L,C); put(left,C,0); put(left[:,::-1],C,C+L)
Image.fromarray(im).save('web/frame.png'); print(S)
# a tight crop of the Ganesha for inside the doorway
g=Image.open('web/ganesha.webp').convert('RGB'); ga=np.asarray(g).astype(int)
m=(255*3-ga.sum(2))>40; ys,xs=np.where(m); print('ganesha bbox',xs.min(),ys.min(),xs.max(),ys.max())
g.crop((xs.min()-6,ys.min()-6,xs.max()+6,ys.max()+6)).save('web/ganesha-sm.webp',quality=80)
