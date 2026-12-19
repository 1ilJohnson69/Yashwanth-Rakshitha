# Resizes the artworks for phones and gives full-bleed paintings soft, watercolour-ragged
# top/bottom edges so they bleed into the paper page.
import numpy as np, cv2, os
from PIL import Image
S='src'; O='web'; os.makedirs(O,exist_ok=True)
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
def whiten(im):
    a=np.asarray(im.convert('RGB')).astype(np.float32)
    b=np.concatenate([a[:6].reshape(-1,3),a[-6:].reshape(-1,3),a[:,:6].reshape(-1,3),a[:,-6:].reshape(-1,3)])
    bg=np.median(b,0); return Image.fromarray(np.clip(a*255/bg,0,255).astype(np.uint8))
def fitw(im,w): return im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
def save(im,name,q=78):
    im.save(f'{O}/{name}.webp',quality=q,method=6); print(name,im.size,os.path.getsize(f'{O}/{name}.webp')//1024,'KB')
# landing temple + sky
save(fitw(Image.open('g60.png'),720),'temple',82)
save(Image.open('sky.jpg').convert('RGB'),'sky',72)
# multiply-on-paper artworks (light backgrounds)
save(whiten(fitw(Image.open(f'{S}/53.jpg'),760)),'ganesha')
save(whiten(fitw(Image.open(f'{S}/61.jpg'),735)),'arch')
g=whiten(fitw(Image.open(f'{S}/64.jpg').convert('RGB').crop((0,0,1169,960)),780))
a=np.asarray(g).astype(np.float32); h=a.shape[0]; yy=np.linspace(0,1,h)[:,None,None]
f=np.clip((yy-0.80)/0.2,0,1); a=a*(1-f)+255*f; save(Image.fromarray(a.astype(np.uint8)),'kadapa')
save(whiten(fitw(Image.open(f'{S}/66.jpg'),700)),'vizag')
save(whiten(fitw(Image.open(f'{S}/67.jpg'),700)),'thanks')
# full-bleed paintings with ragged edges
for src,name,t,b in (('59','reception-kadapa',60,90),('57','wedding',70,120),('58','vratham',60,80),
                     ('56','reception-vizag',80,60),('62','countdown',70,150),('65','finale',0,90),('69','info',0,110),('68','spare-kashi',0,90)):
    im=fitw(Image.open(f'{S}/{src}.jpg'),780)
    save(ragged(im,t,b,int(src)),name)
# paper grain tile (tileable)
r=np.random.default_rng(3).random((256,256)).astype(np.float32)
def wblur(x,s):
    p=64; y=np.pad(x,p,mode='wrap'); return cv2.GaussianBlur(y,(0,0),s)[p:-p,p:-p]
fine=wblur(r,0.7)
coarse=wblur(np.random.default_rng(4).random((256,256)).astype(np.float32),9)
v=(fine-fine.mean())/fine.std()*5+(coarse-coarse.mean())/coarse.std()*3
base=np.array([248,243,233],np.float32)
tile=np.clip(base+v[...,None],0,255).astype(np.uint8)
Image.fromarray(tile).save(f'{O}/paper.jpg',quality=80)
