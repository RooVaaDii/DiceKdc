"""Alegreya (variable, sous-ensemble latin de Google Fonts) : chiffres alignés par défaut.

Le navigateur n'applique pas « lnum » sur ce sous-ensemble : on fait pointer les chiffres 0-9 du cmap
vers leurs glyphes « .lf ». Usage : python3 tools/art/font-lining.py source.woff2 fonts/alegreya-var.woff2
(source : le fichier latin servi par fonts.gstatic.com pour Alegreya wght 400..900). Police sous SIL OFL 1.1.
"""
import sys
from fontTools.ttLib import TTFont

src, dst = sys.argv[1], sys.argv[2]
t = TTFont(src)
names = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
glyphs = set(t.getGlyphOrder())
for table in t['cmap'].tables:
    if not table.isUnicode():
        continue
    for i, n in enumerate(names):
        cp = ord('0') + i
        if cp in table.cmap and f'{n}.lf' in glyphs:
            table.cmap[cp] = f'{n}.lf'
t.flavor = 'woff2'
t.save(dst)
print(dst)
