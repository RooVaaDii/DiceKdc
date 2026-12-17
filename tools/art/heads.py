#!/usr/bin/env python3
"""Têtes de joueur (capybaras costumés) depuis la planche tools/art/src/heads/planche.png.

  python3 tools/art/heads.py

La planche : 6 × 3 têtes sur un fond sombre avec un halo plus clair autour de chacune. Détourage :
  - le halo (pixels non « encre », reliés au bord de la case) est du fond ;
  - les grandes plages sombres reliées au bord (ouverture morphologique) aussi ;
  - on garde la plus grande composante restante, trous bouchés.
Trois têtes, dont le contour se perd dans le fond, sont tracées à la main (POLY).
Un liseré d'encre de 2 px est redessiné tout autour (effet autocollant) : il cache les bords imparfaits
et ferme le bas du buste. Sortie : img/heads/<id>.webp, 192 × 192, transparent, tête calée en bas au centre.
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
ROWS = [(0, 362), (362, 700), (700, 1024)]
INK = (18, 22, 34)  # BGR, l'encre des contours de la planche
SIZE = 192
NARROW = {1}  # fenêtre de 256 px : la case voisine déborderait
SCALE = 0.62  # même échelle pour toutes : les têtes gardent leurs tailles relatives

# contours tracés à la main (coordonnées dans la case, fenêtre de 270 px de large)
POLY = {
    6: [(38, 97), (45, 80), (60, 58), (80, 50), (100, 52), (130, 62), (150, 75), (165, 70), (190, 78), (205, 88), (250, 100), (250, 112), (234, 118), (242, 135), (258, 150), (260, 162), (255, 174), (246, 190), (238, 205), (230, 215), (234, 240), (240, 262), (230, 297), (200, 306), (175, 292), (158, 276), (130, 280), (60, 292), (44, 268), (58, 248), (85, 232), (95, 220), (88, 198), (76, 176), (58, 166), (56, 150), (68, 134), (82, 120), (58, 110), (40, 106)],
    14: [(4, 40), (20, 14), (50, 4), (85, 6), (110, 3), (127, 20), (136, 48), (165, 46), (200, 43), (246, 50), (246, 68), (232, 76), (232, 98), (243, 116), (246, 150), (238, 170), (218, 176), (212, 205), (204, 216), (198, 250), (186, 266), (170, 270), (120, 277), (60, 268), (44, 252), (54, 224), (58, 196), (72, 180), (68, 162), (32, 142), (20, 120), (24, 100), (38, 82), (14, 70)],
    15: [(53, 140), (58, 110), (73, 84), (100, 60), (130, 46), (166, 43), (177, 60), (206, 70), (226, 84), (237, 104), (240, 136), (230, 160), (216, 166), (208, 174), (218, 186), (222, 214), (208, 240), (192, 262), (160, 272), (120, 274), (60, 268), (38, 252), (20, 226), (20, 200), (33, 184), (48, 170)],
}


def fill_holes(m):
    h, w = m.shape
    ff = m.copy()
    cv2.floodFill(ff, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 255)
    return m | cv2.bitwise_not(ff)


def auto_mask(cell):
    lum = cv2.cvtColor(cell, cv2.COLOR_BGR2GRAY)
    nonink = (lum >= 56).astype(np.uint8)
    _, lab = cv2.connectedComponents(nonink, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outside = np.isin(lab, list(edge)) & (nonink == 1)
    ink = (lum < 58).astype(np.uint8)
    big = cv2.morphologyEx(ink, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))
    _, lb = cv2.connectedComponents(big, connectivity=8)
    edge = set(np.unique(np.concatenate([lb[0], lb[-1], lb[:, 0], lb[:, -1]]))) - {0}
    dark = cv2.dilate(np.isin(lb, list(edge)).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))) > 0
    cand = (~outside & ~dark).astype(np.uint8)
    n, l2, st, _ = cv2.connectedComponentsWithStats(cand, connectivity=4)
    best = max(range(1, n), key=lambda k: st[k, cv2.CC_STAT_AREA])
    m = fill_holes((l2 == best).astype(np.uint8) * 255)
    return cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))


def main():
    sheet = cv2.imread(SRC)
    os.makedirs(OUT, exist_ok=True)
    for i, name in enumerate(IDS):
        r, c = divmod(i, 6)
        y0, y1 = ROWS[r]
        x0 = c * 256 if i in POLY or i in NARROW else max(0, c * 256 - 8)
        x1 = min(sheet.shape[1], c * 256 + (270 if i in POLY else 256 if i in NARROW else 276))
        cell = sheet[y0:y1, x0:x1].copy()
        if i in POLY:
            m = np.zeros(cell.shape[:2], np.uint8)
            cv2.fillPoly(m, [np.array(POLY[i], np.int32)], 255)
        else:
            m = auto_mask(cell)
        # liseré d'encre tout autour
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        outer = cv2.dilate(m, k)
        ring = (outer > 0) & (m == 0)
        cell[ring] = INK
        alpha = cv2.GaussianBlur(outer, (3, 3), 0)
        rgba = cv2.cvtColor(cell, cv2.COLOR_BGR2BGRA)
        rgba[:, :, 3] = alpha
        ys, xs = np.where(alpha > 0)
        crop = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        crop = cv2.resize(crop, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_AREA)
        h, w = crop.shape[:2]
        if h > SIZE or w > SIZE:
            f = min(SIZE / h, SIZE / w)
            crop = cv2.resize(crop, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
            h, w = crop.shape[:2]
        out = np.zeros((SIZE, SIZE, 4), np.uint8)
        ox = (SIZE - w) // 2
        out[SIZE - h:, ox:ox + w] = crop
        cv2.imwrite(os.path.join(OUT, name + '.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 90])
        print(name, (w, h), 'bord' if xs.max() >= cell.shape[1] - 2 or xs.min() <= 1 else '')


if __name__ == '__main__':
    main()
