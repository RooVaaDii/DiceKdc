"""Résultat de tour : les 5 paliers « Belle bourse ! » de la planche fournie (tools/art/src/bank/belle-bourse.png).
Fond parchemin détouré (remplissage depuis les bords, couleur proche du fond lissé), légendes « … pts » retirées,
chaque palier recadré, le texte du ruban effacé (repeint depuis le ruban autour), écrit en webp dans img/bank/tier-N.webp.
Imprime pour chaque palier la courbe du texte effacé (x0, x1, y = a·x² + b·x + c, hauteur), à reporter dans
js/ui/bank-fx.js (RIBBON) : le titre du palier y est réécrit en SVG le long du ruban.  Usage : python3 tools/art/bank.py"""
from pathlib import Path
import numpy as np
import cv2
from PIL import Image


def detext(rgba, mode):
    """Efface le texte du ruban : face du ruban (crème, or ou rouge), trous de la face = lettres, repeints."""
    rgb = rgba[:, :, :3].copy()
    a = rgba[:, :, 3]
    h, w = a.shape
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    band = np.zeros_like(gray, bool)
    band[int(h * .5):int(h * .9), :] = True
    hu, sa, va = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    if mode == 'red': face = ((hu < 12) | (hu > 170)) & (sa > 120)
    elif mode == 'gold': face = (hu >= 15) & (hu <= 26) & (va > 225) & (sa > 95) & (sa < 170)
    else: face = (gray > 175) & (sa < 120)
    face = cv2.morphologyEx((face & band & (a > 200)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(face)
    reg = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    cnts, _ = cv2.findContours(reg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    filled = np.zeros_like(reg)
    cv2.drawContours(filled, cnts, -1, 1, cv2.FILLED)
    filled = cv2.erode(filled, np.ones((5, 5), np.uint8))
    text = (filled > 0) & (reg == 0)
    text = cv2.dilate(text.astype(np.uint8), np.ones((5, 5), np.uint8)) & filled
    clean = cv2.inpaint(rgb, text * 255, 7, cv2.INPAINT_TELEA)
    # ligne médiane du ruban lui-même (milieu entre ses bords haut et bas, colonne par colonne) : le titre suit
    # la courbe et l'inclinaison du ruban, pas celles des lettres effacées
    ys, xs = np.where(text > 0)
    tx0, tx1 = int(np.percentile(xs, 2)), int(np.percentile(xs, 98))
    mx, my, th = [], [], []
    for x in range(tx0, tx1 + 1, 3):
        col = np.where(filled[:, x] > 0)[0]
        if len(col) > 10:
            mx.append(x); my.append((col.min() + col.max()) / 2); th.append(col.max() - col.min())
    mid = np.polyfit(mx, my, 2)
    cols = {}
    for x, y in zip(xs, ys): cols.setdefault(x // 4, []).append(y)
    cx = np.array([k * 4 + 2 for k in cols]); cy = np.array([np.mean(v) for v in cols.values()])
    fit = np.polyfit(cx, cy, 2)
    hgt = float(np.percentile([max(v) - min(v) for v in cols.values()], 85))
    x0, x1 = np.percentile(xs, 2), np.percentile(xs, 98)
    return np.dstack([clean, a]), (int(x0), int(x1), [round(float(v), 6) for v in mid], round(hgt, 1), round(float(np.median(th)), 1))


ROOT = Path(__file__).resolve().parents[2]
im = np.array(Image.open(ROOT / 'tools/art/src/bank/belle-bourse.png').convert('RGB')).astype(np.float32)
H, W, _ = im.shape
# fond : remplissage depuis les bords, de proche en proche (suit le dégradé du parchemin, s'arrête aux contours)
CAP = int(H * 0.872)  # légendes du bas (« 50 – 199 pts » et lys) : retirées
src = cv2.GaussianBlur(im.astype(np.uint8), (5, 5), 0)
src[CAP:, :] = src[CAP - 1, :]
# barrière : les contours à l'encre, épaissis, pour que le remplissage ne passe pas par un trou du trait
ink = (cv2.cvtColor(src, cv2.COLOR_RGB2GRAY) < 150).astype(np.uint8)
ink = cv2.dilate(ink, np.ones((5, 5), np.uint8))
ink[CAP:, :] = 0
src[ink > 0] = 0
mask = np.zeros((H + 2, W + 2), np.uint8)
flags = 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8)
for x in range(0, W, 7):
    for y in (0, H - 1):
        if mask[y + 1, x + 1] == 0:
            cv2.floodFill(src, mask, (x, y), 0, (5, 5, 5), (5, 5, 5), flags)
for y in range(0, H, 7):
    for x in (0, W - 1):
        if mask[y + 1, x + 1] == 0:
            cv2.floodFill(src, mask, (x, y), 0, (5, 5, 5), (5, 5, 5), flags)
bgmask = mask[1:-1, 1:-1] > 0
bgmask = cv2.morphologyEx(bgmask.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
bgmask &= ~(cv2.dilate(ink, np.ones((3, 3), np.uint8)) > 0) | (cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_RGB2GRAY) > 200)
# trous intérieurs (fonds crème enclos) : remplis
obj = (~bgmask).astype(np.uint8)
cnts, _ = cv2.findContours(obj, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
filled = np.zeros_like(obj)
cv2.drawContours(filled, cnts, -1, 1, thickness=cv2.FILLED)
bgmask = filled == 0
alpha = np.where(bgmask, 0, 255).astype(np.uint8)
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
alpha[CAP:, :] = 0
rgba = np.dstack([im.astype(np.uint8), alpha])
# colonnes : séparations là où la colonne est entièrement transparente
cols = (alpha > 40).sum(axis=0)
runs, inrun, start = [], False, 0
for x, v in enumerate(cols):
    if v > 3 and not inrun: inrun, start = True, x
    elif v <= 3 and inrun:
        inrun = False
        if x - start > 60: runs.append((start, x))
if inrun: runs.append((start, W))
print('paliers', len(runs), runs)
out = ROOT / 'img/bank'
out.mkdir(parents=True, exist_ok=True)
for i, (x0, x1) in enumerate(runs):
    a = alpha[:, x0:x1]
    ys = np.where((a > 40).sum(axis=1) > 2)[0]
    y0, y1 = max(0, ys[0] - 4), min(H, ys[-1] + 5)
    tile = Image.fromarray(rgba[y0:y1, max(0, x0 - 4):min(W, x1 + 4)], 'RGBA')
    tile.thumbnail((520, 520), Image.LANCZOS)
    arr, curve = detext(np.array(tile.convert('RGBA')), ['cream', 'cream', 'cream', 'gold', 'red'][i])
    print('ruban', i, tile.size, curve)
    tile = Image.fromarray(arr, 'RGBA')
    tile.save(out / f'tier-{i}.webp', quality=88, alpha_quality=90, method=6)
    print(f'tier-{i}', tile.size)
