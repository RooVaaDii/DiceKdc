"""Textures du cabinet (noyer, cuir, parchemin) : bruit procédural, sortie dans img/cab/."""
import os
import numpy as np
from PIL import Image, ImageFilter
rng=np.random.default_rng(7)
def noise(h,w,scale,octaves=5,seed=0,sx=1,sy=1):
    r=np.random.default_rng(seed); out=np.zeros((h,w)); amp=1; tot=0
    for o in range(octaves):
        gh=max(2,int(h/scale*sy*2**o)); gw=max(2,int(w/scale*sx*2**o))
        g=r.random((gh,gw))
        im=Image.fromarray((g*255).astype(np.uint8)).resize((w,h),Image.BICUBIC)
        out+=np.asarray(im,float)/255*amp; tot+=amp; amp*=.5
    return out/tot
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','img','cab')
os.makedirs(OUT,exist_ok=True)
def save(a,name,q=84):
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(os.path.join(OUT,name),quality=q)

# --- noyer : planches horizontales ---
H,W=512,1024
y=np.arange(H)[:,None]; x=np.arange(W)[None,:]
n=noise(H,W,160,5,1,sx=.15,sy=3)
fine=noise(H,W,40,4,2,sx=.08,sy=6)
grain=np.sin((y*0.9+n*60+fine*14)*0.55)*.5+.5
v=0.55+0.30*n+0.18*grain**3-0.1*fine
plank=(y%128)
seam=np.exp(-((plank-0)**2)/3)+np.exp(-((plank-127)**2)/3)
v*= (1-0.55*seam)
v*= 1-0.15*np.exp(-((plank-4)**2)/30)
base=np.array([30,17,9]); hi=np.array([104,62,32])
img=base[None,None,:]+(hi-base)[None,None,:]*v[...,None]-30*seam[...,None]
save(img,'walnut.jpg')

# --- cuir brun du tapis ---
H,W=760,1100
n1=noise(H,W,220,5,3); n2=noise(H,W,18,3,4); n3=noise(H,W,6,2,5)
cr=noise(H,W,60,3,6); creases=np.exp(-((cr-0.5)*22)**2)
v=0.5+0.45*(n1-0.5)*2*0.6+0.25*(n2-0.5)+0.18*(n3-0.5)-0.10*creases
yy,xx=np.mgrid[0:H,0:W]; d=np.sqrt(((xx-W/2)/(W/2))**2+((yy-H/2)/(H/2))**2)
v*=1-0.45*np.clip(d-0.45,0,1)
base=np.array([52,26,14]); hi=np.array([150,86,48])
img=base+(hi-base)*np.clip(v,0,1.2)[...,None]
save(img,'cuir-brun.jpg')

# --- parchemin ---
H,W=900,520
n1=noise(H,W,200,5,8); n2=noise(H,W,12,3,9)
yy,xx=np.mgrid[0:H,0:W]; e=np.minimum(np.minimum(xx,W-1-xx),np.minimum(yy,H-1-yy))
edge=np.exp(-e/40)
v=0.85+0.12*(n1-0.5)*2+0.06*(n2-0.5)-0.35*edge
base=np.array([120,84,42]); hi=np.array([246,232,200])
img=base+(hi-base)*np.clip(v,0,1)[...,None]
save(img,'parchemin.jpg')
print('ok')
