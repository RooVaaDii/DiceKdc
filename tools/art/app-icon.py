#!/usr/bin/env python3
"""Icône de l'app (v6) depuis l'illustration fournie : tools/art/src/icon/icone.png.

  python3 tools/art/app-icon.py

L'illustration est un carré arrondi crème sur fond noir. Le noir autour (et le liseré d'anticrénelage)
est repeint en crème pour que l'icône soit pleine (chaque système arrondit à sa façon).
Sorties dans icons/ : icon-192-v6.png, icon-512-v6.png, apple-touch-icon-v6.png (180, recadrée plus serrée),
icon-maskable-512-v6.png (toute l'image : le dessin reste dans la zone sûre).
"""
import os
import cv2
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'art', 'src', 'icon', 'icone.png')
OUT = os.path.join(ROOT, 'icons')

im = cv2.imread(SRC)
h, w = im.shape[:2]
lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
dark = (lum < 70).astype(np.uint8)
_, lab = cv2.connectedComponents(dark, connectivity=4)
outside = np.isin(lab, [lab[0, 0], lab[0, -1], lab[-1, 0], lab[-1, -1]]) & (dark == 1)
outside = cv2.dilate(outside.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0
cream = np.median(im[h // 2 - 40:h // 2 + 40, 110:150].reshape(-1, 3), axis=0).astype(np.uint8)
full = im.copy()
full[outside] = cream

def save(img, size, name):
    cv2.imwrite(os.path.join(OUT, name), cv2.resize(img, (size, size), interpolation=cv2.INTER_AREA))

m = int(w * 0.06)  # recadrage : le dessin occupe davantage l'icône
tight = full[m:h - m, m:w - m]
save(tight, 192, 'icon-192-v6.png')
save(tight, 512, 'icon-512-v6.png')
save(tight, 180, 'apple-touch-icon-v6.png')
save(full, 512, 'icon-maskable-512-v6.png')
print('icônes v6 écrites, crème', cream.tolist())
