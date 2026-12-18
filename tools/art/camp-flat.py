#!/usr/bin/env python3
"""Ennemis des actes II à IV depuis la planche fournie (tools/art/src/camp/actes2-4.png, 2 rangées de 5).

  python3 tools/art/camp-flat.py

Chaque figure est isolée (composantes connexes de l'encre, les débords des voisines repeints en fond),
recadrée en carré posé sur sa base, sur l'aplat crème de la planche (sans cadre). Sortie dans img/camp/ :
  <ennemi>.webp        vignette carrée encadrée, 288 px
  <ennemi>-card.webp   la carte, le nom en fraktur sous l'illustration, 360 px de large
"""
import io
import os
import cv2
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'art', 'src', 'camp', 'actes2-4.png')
OUT = os.path.join(ROOT, 'img', 'camp')
FONT = os.path.join(ROOT, 'fonts', 'taverne-fraktur-700.woff2')

# rangée -> (id, nom sur la carte), de gauche à droite
ROWS = [
    [('goules', 'Les Goules'), ('feux_follets', 'Les Feux follets'), ('troll', 'Le Troll du pont'),
     ('sorciere', 'Morgane des marais'), ('gargouilles', 'Les Gargouilles')],
    [('cultistes', 'Les Cultistes'), ('liche', 'La Liche'), ('dragon', 'Aldaroth le Rouge'),
     ('spectres', 'Les Spectres'), ('roi_mort', 'Le Roi sans tête')],
]
BANDS = [(60, 410), (500, 860)]  # hauteur des rangées (sans les légendes)
BG = np.array([250, 235, 219])

INK = (59, 26, 18)


def figures(rgb):
    """Pour chaque rangée : masques des figures (composantes de l'encre attribuées au centre le plus proche)."""
    d = np.abs(rgb.astype(int) - BG).sum(2)
    ink = (d > 60).astype(np.uint8)
    out = []
    for (y0, y1), row in zip(BANDS, ROWS):
        band = np.zeros_like(ink)
        band[y0:y1] = ink[y0:y1]
        n, lab, stats, cent = cv2.connectedComponentsWithStats(band, connectivity=8)
        w = rgb.shape[1]
        centers = [(k + 0.5) * w / len(row) for k in range(len(row))]
        masks = [np.zeros_like(ink) for _ in row]
        for c in range(1, n):
            if stats[c, cv2.CC_STAT_AREA] < 12:
                continue
            k = int(np.argmin([abs(cent[c][0] - x) for x in centers]))
            masks[k][lab == c] = 1
        out.append(masks)
    return out


def isolate(rgb, masks, k):
    """La figure k seule : bornes, et l'image où les débords des autres figures sont repeints en fond."""
    others = np.zeros_like(masks[k])
    for j, m in enumerate(masks):
        if j != k:
            others |= m
    others = cv2.dilate(others, np.ones((7, 7), np.uint8))
    img = rgb.copy()
    img[(others > 0) & (masks[k] == 0)] = BG
    # au-delà du milieu entre deux figures, le losange de la voisine est repeint en fond aussi
    span = [(np.nonzero(m.any(0))[0].min(), np.nonzero(m.any(0))[0].max()) for m in masks]
    lo = (span[k - 1][1] + span[k][0]) // 2 if k else 0
    hi = (span[k][1] + span[k + 1][0]) // 2 if k + 1 < len(masks) else img.shape[1]
    out = np.zeros(img.shape[:2], bool)
    out[:, :lo] = True
    out[:, hi:] = True
    img[out & (masks[k] == 0)] = BG
    ys, xs = np.nonzero(masks[k])
    return img, (xs.min(), ys.min(), xs.max(), ys.max())


def crop_square(img, box, pad=14):
    x0, y0, x1, y1 = box
    side = max(x1 - x0, y1 - y0) + 2 * pad
    cx = (x0 + x1) / 2
    left, top = int(round(cx - side / 2)), int(y1 - side + 1)  # posée sur sa base
    canvas = np.empty((side, side, 3), np.uint8)
    canvas[:] = BG
    H, W = img.shape[:2]
    sx0, sy0 = max(0, left), max(0, top)
    sx1, sy1 = min(W, left + side), min(H, top + side)
    canvas[sy0 - top:sy1 - top, sx0 - left:sx1 - left] = img[sy0:sy1, sx0:sx1]
    return Image.fromarray(canvas)


def plain(art, W, Hh, u, banner=None, font=None):
    """Aplat crème de la planche, l'illustration posée en haut ; le nom en fraktur dessous, en option."""
    im = Image.new('RGBA', (round(W * u), round(Hh * u)), tuple(int(c) for c in BG) + (255,))
    side = round(W * u)
    im.paste(art.resize((side, side), Image.LANCZOS), (0, 0))
    if banner:
        dr = ImageDraw.Draw(im)
        y0, y1 = side, round(Hh * u)
        size = 15 * u
        while True:
            f = ImageFont.truetype(io.BytesIO(font), round(size))
            if dr.textlength(banner, font=f) <= (W - 16) * u or size < 8 * u:
                break
            size *= 0.95
        dr.text((W * u / 2, (y0 + y1) / 2 - 1 * u), banner, font=f, fill=INK, anchor='mm')
    return im


def rounded(im, r):
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.size[0] - 1, im.size[1] - 1), r, fill=255)
    im.putalpha(Image.fromarray(np.minimum(np.asarray(m), np.asarray(im.getchannel('A')))))
    return im


def ttf():
    f = TTFont(FONT)
    f.flavor = None
    buf = io.BytesIO()
    f.save(buf)
    return buf.getvalue()


def main():
    rgb = np.asarray(Image.open(SRC).convert('RGB'))
    font = ttf()
    for row, masks in zip(ROWS, figures(rgb)):
        for k, (eid, name) in enumerate(row):
            img, box = isolate(rgb, masks, k)
            art = crop_square(img, box)
            tile = plain(art, 120, 120, 4)
            rounded(tile.resize((288, 288), Image.LANCZOS), 10).save(os.path.join(OUT, eid + '.webp'), quality=82, method=6)
            card = plain(art, 120, 146, 4, banner=name, font=font)
            card = card.resize((360, round(360 * 146 / 120)), Image.LANCZOS)
            rounded(card, 14).save(os.path.join(OUT, eid + '-card.webp'), quality=82, method=6)
            print('img/camp/' + eid, tuple(int(v) for v in box))


if __name__ == '__main__':
    main()
