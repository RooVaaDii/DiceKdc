"""« Rien ne marque » : l'illustration fournie (tools/art/src/farkle/rien-ne-marque.png), fond crème détouré
(remplissage depuis les bords, arrêté par les traits à l'encre ; le losange et les ombres restent),
recadrée et écrite en webp dans img/bank/farkle.webp.  Usage : python3 tools/art/farkle.py"""
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
im = np.array(Image.open(ROOT / 'tools/art/src/farkle/rien-ne-marque.png').convert('RGB'))
H, W, _ = im.shape
src = cv2.GaussianBlur(im, (5, 5), 0)
ink = (cv2.cvtColor(src, cv2.COLOR_RGB2GRAY) < 150).astype(np.uint8)
ink = cv2.dilate(ink, np.ones((5, 5), np.uint8))
src[ink > 0] = 0
mask = np.zeros((H + 2, W + 2), np.uint8)
flags = 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8)
for x in range(0, W, 7):
    for y in (0, H - 1):
        if mask[y + 1, x + 1] == 0:
            cv2.floodFill(src, mask, (x, y), 0, (4, 4, 4), (4, 4, 4), flags)
for y in range(0, H, 7):
    for x in (0, W - 1):
        if mask[y + 1, x + 1] == 0:
            cv2.floodFill(src, mask, (x, y), 0, (4, 4, 4), (4, 4, 4), flags)
bg = mask[1:-1, 1:-1] > 0
bg = cv2.morphologyEx(bg.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
alpha = np.where(bg, 0, 255).astype(np.uint8)
alpha = cv2.GaussianBlur(alpha, (5, 5), 0)
ys, xs = np.where(alpha > 40)
y0, y1, x0, x1 = max(0, ys.min() - 6), min(H, ys.max() + 7), max(0, xs.min() - 6), min(W, xs.max() + 7)
tile = Image.fromarray(np.dstack([im, alpha])[y0:y1, x0:x1], 'RGBA')
tile.thumbnail((560, 560), Image.LANCZOS)
out = ROOT / 'img/bank/farkle.webp'
tile.save(out, quality=88, alpha_quality=90, method=6)
print('farkle', tile.size)
