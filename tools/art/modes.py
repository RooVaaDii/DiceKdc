"""Écran Jouer : les 3 icônes de mode de la planche fournie (tools/art/src/modes/modes.png, fond déjà transparent).
Chaque icône est séparée par les colonnes vides, recadrée au carré et écrite en webp dans img/modes/<mode>.webp.
Usage : python3 tools/art/modes.py"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
im = Image.open(ROOT / 'tools/art/src/modes/modes.png').convert('RGBA')
a = np.array(im)[..., 3]
cols = (a > 40).sum(axis=0)
runs, start = [], None
for x, v in enumerate(list(cols) + [0]):
    if v > 2 and start is None: start = x
    elif v <= 2 and start is not None:
        if x - start > 60: runs.append((start, x))
        start = None
assert len(runs) == 3, runs
out = ROOT / 'img/modes'
out.mkdir(parents=True, exist_ok=True)
for name, (x0, x1) in zip(('classic', 'powers', 'adventure'), runs):
    ys = np.where((a[:, x0:x1] > 40).sum(axis=1) > 2)[0]
    y0, y1 = ys[0], ys[-1] + 1
    s = max(x1 - x0, y1 - y0) + 8
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    tile = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    tile.paste(im.crop((cx - s // 2, cy - s // 2, cx - s // 2 + s, cy - s // 2 + s)), (0, 0))
    tile = tile.resize((288, 288), Image.LANCZOS)
    tile.save(out / f'{name}.webp', quality=88, alpha_quality=90, method=6)
    print(name, (x0, x1, y0, y1), tile.size, (out / f'{name}.webp').stat().st_size)
