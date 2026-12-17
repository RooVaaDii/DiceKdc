"""Police des titres : UnifrakturCook (OFL) dont le « k » se lisait comme un « f ».
On redessine le k (fût du l + bras et jambe en biais) et on renomme la police,
comme l'exige la licence (nom réservé). Source : tools/art/src/unifrakturcook-700.woff2.
Usage : python3 tools/art/fraktur-k.py"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import RecordingPen

ROOT = Path(__file__).resolve().parents[2]
f = TTFont(ROOT / 'tools/art/src/unifrakturcook-700.woff2')
gs = f.getGlyphSet()
rec = RecordingPen(); gs['l'].draw(rec)
pen = TTGlyphPen(gs); rec.replay(pen)
def poly(pts):
    pen.moveTo(pts[0])
    for p in pts[1:]: pen.lineTo(p)
    pen.closePath()
poly([(300, 520), (300, 700), (610, 1000), (700, 1090), (790, 1000), (700, 905)])           # bras, tête losangée
poly([(300, 640), (460, 560), (700, 120), (780, 40), (700, 10), (560, 40), (300, 470)])     # jambe, pied en biseau
f['glyf']['k'] = pen.glyph()
f['hmtx']['k'] = (860, 21)
NAME = 'Taverne Fraktur'
for r in f['name'].names:
    if r.nameID in (1, 4, 16, 21): r.string = NAME
    elif r.nameID == 6: r.string = 'TaverneFraktur-Bold'
    elif r.nameID == 3: r.string = 'TaverneFraktur-Bold;derived-from-UnifrakturCook'
f.flavor = 'woff2'
f.save(ROOT / 'fonts/taverne-fraktur-700.woff2')
print('fonts/taverne-fraktur-700.woff2')
