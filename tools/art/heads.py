#!/usr/bin/env python3
"""Têtes de joueur (capybaras costumés) depuis la planche tools/art/src/heads/planche.png.

  python3 tools/art/heads.py

La planche est déjà détourée (PNG transparent) : on ne touche pas au dessin. Chaque morceau opaque
(composante connexe de l'alpha) est rangé dans la case (6 × 3) de son centre ; chaque tête est recadrée
au plus juste et posée en bas au centre d'un carré transparent de 256 px, à la même échelle pour toutes.
Sortie : img/heads/<id>.webp (qualité 92, alpha intact).
"""
import os
import cv2
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'art', 'src', 'heads', 'planche.png')
OUT = os.path.join(ROOT, 'img', 'heads')

IDS = ['chevalier', 'chaperon', 'mage', 'eveque', 'roi', 'archer',
       'troubadour', 'viking', 'medecin', 'moine', 'cuisinier', 'alchimiste',
       'pirate', 'ombre', 'mousquetaire', 'barbare', 'druide', 'erudit']
COLS, NROWS = 6, 3
SIZE = 256


def main():
    from PIL import Image
    sheet = np.array(Image.open(SRC).convert('RGBA'))
    H, W = sheet.shape[:2]
    alpha = sheet[:, :, 3]
    n, lab, st, cen = cv2.connectedComponentsWithStats((alpha > 8).astype(np.uint8), connectivity=8)
    boxes = {}
    for k in range(1, n):
        if st[k, cv2.CC_STAT_AREA] < 30:
            continue
        cx, cy = cen[k]
        cell = int(cy // (H / NROWS)) * COLS + int(cx // (W / COLS))
        x, y, w, h = st[k, :4]
        b = boxes.setdefault(cell, [x, y, x + w, y + h, []])
        b[0], b[1], b[2], b[3] = min(b[0], x), min(b[1], y), max(b[2], x + w), max(b[3], y + h)
        b[4].append(k)
    crops = {}
    for cell, (x0, y0, x1, y1, ks) in boxes.items():
        keep = np.isin(lab[y0:y1, x0:x1], ks)
        crop = sheet[y0:y1, x0:x1].copy()
        crop[~keep] = 0
        crops[cell] = crop
    biggest = max(max(c.shape[0], c.shape[1]) for c in crops.values())
    f = min(1.0, (SIZE - 4) / biggest)
    os.makedirs(OUT, exist_ok=True)
    for cell, name in enumerate(IDS):
        c = Image.fromarray(crops[cell])
        if f < 1:
            c = c.resize((round(c.width * f), round(c.height * f)), Image.LANCZOS)
        out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        out.alpha_composite(c, ((SIZE - c.width) // 2, SIZE - c.height))
        out.save(os.path.join(OUT, name + '.webp'), quality=92, alpha_quality=100, method=6)
        print(name, c.size)


if __name__ == '__main__':
    main()
