import numpy as np
from PIL import Image
T=512; rng=np.random.default_rng(4)
y,x=np.mgrid[0:T,0:T]/T
def fnoise(octs, base, amp0=1.0):
    out=np.zeros((T,T))
    for o in range(octs):
        f=base*2**o
        for _ in range(6):
            kx,ky=rng.integers(-f,f+1,2)
            if kx==0 and ky==0: continue
            ph=rng.uniform(0,2*np.pi)
            out+= amp0/(2**o)*np.cos(2*np.pi*(kx*x+ky*y)+ph)/np.hypot(kx,ky)**0.2
    return out/np.abs(out).max()
t=fnoise(6,2)
t2=fnoise(5,3)
# veines principales en diagonale (période entière pour le raccord)
v=np.sin(2*np.pi*(2*x+1*y)+4.2*t)
vein=np.exp(-(np.abs(v)/0.07)**1.4)
v2=np.sin(2*np.pi*(3*x-2*y)+5.5*t2+1.3)
fine=np.exp(-(np.abs(v2)/0.03)**1.2)
cloud=fnoise(4,1)*0.5+0.5
w3=np.sin(2*np.pi*(1*x+3*y)+6*fnoise(5,2)+0.7)
white=np.exp(-(np.abs(w3)/0.05)**1.3)
base=0.62+0.12*cloud
lum=base*(1-0.55*vein)*(1-0.25*fine)+0.22*white*(1-vein)
r=lum*0.98; g=lum*0.985; b=lum*1.02
# halo grisé autour des veines
halo=np.exp(-(np.abs(v)/0.25)**2)
r-=0.05*halo; g-=0.05*halo; b-=0.035*halo
img=np.clip(np.stack([r,g,b],-1)*255,0,255).astype(np.uint8)
Image.fromarray(img).save('tex/marble.png')
