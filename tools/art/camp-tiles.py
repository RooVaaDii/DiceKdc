#!/usr/bin/env python3
"""Vignettes de la campagne depuis les planches d'enluminure (tools/art/src/camp/*.webp).

  python3 tools/art/camp-tiles.py

Chaque planche est une rangée de tuiles encadrées (bord d'encre, bande bleue, quadrilobes rouges).
Sortie dans img/camp/ :
  cls-<classe>.webp       portrait de classe, 256 px
  <ennemi>.webp           vignette carrée encadrée, 288 px (le bas du cadre est refait avec le haut retourné,
                          sous la banderole du nom)
  <ennemi>-card.webp      la carte entière avec son nom, 360 px de large
Coins arrondis transparents, pour poser les tuiles sur n'importe quel fond.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageOps

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'art', 'src', 'camp')
OUT = os.path.join(ROOT, 'img', 'camp')

# planche -> noms des tuiles, de gauche à droite
SHEETS = {
    'classes.webp': ['cls-pretre', 'cls-mage', 'cls-chevalier', 'cls-voleur'],
    'acte1.webp': ['loups', 'brigands', 'sanglier', 'chevalier_noir', 'seigneur_brigand'],
}


def runs(v, th, min_len=30):
    on = v > th
    out, s = [], None
    for i, x in enumerate(on):
        if x and s is None:
            s = i
        if not x and s is not None:
            out.append((s, i - 1))
            s = None
    if s is not None:
        out.append((s, len(on) - 1))
    return [r for r in out if r[1] - r[0] > min_len]


def tiles(sheet):
    """Tuiles d'une planche : les colonnes et la rangée où l'encre du cadre est dense."""
    a = np.asarray(sheet.convert('L'))
    dark = a < 120
    cols = runs(dark.mean(axis=0), 0.02)
    rows = runs(dark.mean(axis=1), 0.02)
    y0, y1 = rows[0]
    return [sheet.crop((x0, y0, x1 + 1, y1 + 1)) for x0, x1 in cols]


def rounded(im, r):
    im = im.convert('RGBA')
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.size[0] - 1, im.size[1] - 1), r, fill=255)
    im.putalpha(m)
    return im


def square(card, band=36, corner=66):
    """Carré encadré depuis une carte à banderole : le haut, et le bas du cadre refait par symétrie."""
    w = card.size[0]
    sq = card.crop((0, 0, w, w)).copy()
    sq.paste(ImageOps.flip(card.crop((0, 0, w, band))), (0, w - band))
    sq.paste(ImageOps.flip(card.crop((0, 0, corner, corner))), (0, w - corner))
    sq.paste(ImageOps.flip(card.crop((w - corner, 0, w, corner))), (w - corner, w - corner))
    return sq


def save(im, name, size):
    im = im.resize(size, Image.LANCZOS)
    rounded(im, max(12, size[0] // 20)).save(os.path.join(OUT, name + '.webp'), quality=80, method=6)


def main():
    os.makedirs(OUT, exist_ok=True)
    for file, names in SHEETS.items():
        sheet = Image.open(os.path.join(SRC, file)).convert('RGB')
        found = tiles(sheet)
        assert len(found) == len(names), f'{file} : {len(found)} tuiles pour {len(names)} noms'
        for t, name in zip(found, names):
            if name.startswith('cls-'):
                save(t, name, (256, 256))
            else:
                save(square(t), name, (288, 288))
                save(t, name + '-card', (360, round(t.size[1] * 360 / t.size[0])))
            print('img/camp/' + name)


if __name__ == '__main__':
    main()
