"""Étape 3 de `npm run art` : PNG → WebP (avec transparence) dans img/cab/."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(HERE, 'out', 'png')
dst = os.path.join(HERE, '..', '..', 'img', 'cab')
os.makedirs(dst, exist_ok=True)
for f in sorted(os.listdir(src)):
    im = Image.open(os.path.join(src, f))
    im.save(os.path.join(dst, f.replace('.png', '.webp')), 'WEBP', quality=86, method=6)
print(len(os.listdir(src)), 'webp')
