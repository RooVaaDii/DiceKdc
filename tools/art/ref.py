"""Pièces d'interface découpées dans la maquette (tools/art/ref/maquette.jpg), nettoyées, vers img/ref/.

Textes et dés retirés par inpainting / clonage ; agrandies ×2 (Lanczos + accentuation légère).
Usage : python3 tools/art/ref.py
"""
import os
import cv2
import numpy as np

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, '..', '..', 'img', 'ref')
DBG = os.path.join(HERE, 'out', 'ref')
os.makedirs(OUT, exist_ok=True)
os.makedirs(DBG, exist_ok=True)
SRC = cv2.imread(os.path.join(HERE, 'ref', 'maquette.jpg'))
IM = SRC.copy()  # image de travail, nettoyée au fil du script


def lum(a):
    return cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.int16)


def wipe(rects, mode='bright', thr=38, grow=3, radius=5, k=41):
    """Efface ce qui tranche (texte clair ou foncé) dans les rectangles, puis repeint le fond."""
    global IM
    L = lum(IM)
    med = cv2.medianBlur(cv2.cvtColor(IM, cv2.COLOR_BGR2GRAY), k).astype(np.int16)
    mask = np.zeros(L.shape, np.uint8)
    for (x0, y0, x1, y1) in rects:
        d = L[y0:y1, x0:x1] - med[y0:y1, x0:x1]
        m = d > thr if mode == 'bright' else (d < -thr if mode == 'dark' else np.abs(d) > thr)
        mask[y0:y1, x0:x1] |= (m * 255).astype(np.uint8)
    mask = cv2.dilate(mask, np.ones((2 * grow + 1, 2 * grow + 1), np.uint8))
    IM = cv2.inpaint(IM, mask, radius, cv2.INPAINT_TELEA)
    regrain(mask)


def fill(rects, radius=6):
    """Repeint entièrement des rectangles (petites zones)."""
    global IM
    mask = np.zeros(IM.shape[:2], np.uint8)
    for (x0, y0, x1, y1) in rects:
        mask[y0:y1, x0:x1] = 255
    IM = cv2.inpaint(IM, mask, radius, cv2.INPAINT_TELEA)
    regrain(mask)


def regrain(mask, amt=7):
    """Rend un peu de grain aux zones repeintes (l'inpainting lisse trop)."""
    global IM
    rng = np.random.default_rng(7)
    n = cv2.GaussianBlur(rng.normal(0, amt, IM.shape[:2]).astype(np.float32), (0, 0), .8)
    m = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 2)
    out = IM.astype(np.float32) + (n * m)[..., None]
    IM = np.clip(out, 0, 255).astype(np.uint8)


def clone(dst, src, feather=10):
    """Recouvre le rectangle dst par le contenu de src (même taille), bords fondus."""
    global IM
    x0, y0, x1, y1 = dst
    sx, sy = src
    w, h = x1 - x0, y1 - y0
    patch = IM[sy:sy + h, sx:sx + w].astype(np.float32)
    m = np.zeros((h, w), np.float32)
    m[feather:h - feather, feather:w - feather] = 1
    m = cv2.GaussianBlur(m, (0, 0), feather / 2)[..., None]
    IM[y0:y1, x0:x1] = (patch * m + IM[y0:y1, x0:x1] * (1 - m)).astype(np.uint8)


def up(a, s=2):
    a = cv2.resize(a, None, fx=s, fy=s, interpolation=cv2.INTER_LANCZOS4)
    blur = cv2.GaussianBlur(a, (0, 0), 1.4)
    return cv2.addWeighted(a, 1.5, blur, -.5, 0)


def save(name, box, s=2, alpha=None, q=88):
    x0, y0, x1, y1 = box
    a = up(IM[y0:y1, x0:x1], s)
    if alpha is not None:
        al = cv2.resize(alpha, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR)
        a = np.dstack([a, al])
    cv2.imwrite(os.path.join(OUT, name + '.webp'), a, [cv2.IMWRITE_WEBP_QUALITY, q])
    cv2.imwrite(os.path.join(DBG, name + '.png'), a)


# ---------- Onglets ----------
wipe([(490, 16, 628, 97)], 'bright', thr=30)                       # Jouer (dés + texte), fond bleu
wipe([(682, 22, 812, 100)], 'bright', thr=30)                       # Défis
save('tab-on', (468, 2, 648, 130))
save('tab', (652, 6, 840, 112))
save('arc', (245, 0, 472, 115))

# ---------- Ruban « Manche » ----------
wipe([(720, 179, 944, 207)], 'dark', thr=26)
# le fond bleu du bandeau autour du ruban devient transparent
_rb = IM[162:232, 668:990]
_hsv = cv2.cvtColor(_rb, cv2.COLOR_BGR2HSV).astype(np.float32)
_al = np.clip((_hsv[..., 2] - 52) / 26, 0, 1) * np.clip(1.4 - np.where((_hsv[..., 0] > 95) & (_hsv[..., 0] < 135), _hsv[..., 1] / 120, 0), 0, 1)
_al = cv2.morphologyEx((_al * 255).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
_al = cv2.GaussianBlur(_al, (0, 0), .8)
save('ribbon', (668, 162, 990, 232), alpha=_al)

# ---------- Boutons ----------
wipe([(392, 827, 560, 864)], 'bright', thr=28)
wipe([(680, 819, 956, 873)], 'bright', thr=28)
wipe([(1086, 827, 1250, 864)], 'bright', thr=28)


def frame_alpha(box):
    """Silhouette d'une plaque : enveloppe convexe de son cadre doré (le bois autour devient transparent)."""
    x0, y0, x1, y1 = box
    hsv = cv2.cvtColor(SRC[y0:y1, x0:x1], cv2.COLOR_BGR2HSV)
    g = ((hsv[..., 0] >= 8) & (hsv[..., 0] <= 32) & (hsv[..., 1] > 90) & (hsv[..., 2] > 125)).astype(np.uint8)
    g = cv2.morphologyEx(g, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    pts = cv2.findNonZero(g)
    m = np.zeros((y1 - y0, x1 - x0), np.uint8)
    cv2.fillConvexPoly(m, cv2.convexHull(pts), 255)
    return cv2.GaussianBlur(m, (0, 0), .7)


save('btn-slate', (366, 806, 584, 886), alpha=frame_alpha((366, 806, 584, 886)))
save('btn-navy', (612, 780, 1024, 910), alpha=frame_alpha((612, 780, 1024, 910)))
# variante émail de gueules (même plaque, le bleu passé au rouge)
_hsv = cv2.cvtColor(IM, cv2.COLOR_BGR2HSV)
_b = (_hsv[..., 0] > 85) & (_hsv[..., 0] < 145) & (_hsv[..., 1] > 25)
_hsv[..., 0] = np.where(_b, 176, _hsv[..., 0])
_hsv[..., 1] = np.where(_b, np.clip(_hsv[..., 1].astype(int) * 1.5 + 30, 0, 255), _hsv[..., 1]).astype(np.uint8)
_hsv[..., 2] = np.where(_b, np.clip(_hsv[..., 2].astype(int) * 1.12, 0, 255), _hsv[..., 2]).astype(np.uint8)
_keep = IM
IM = cv2.cvtColor(_hsv, cv2.COLOR_HSV2BGR)
save('btn-crimson', (612, 780, 1024, 910), alpha=frame_alpha((612, 780, 1024, 910)))
IM = _keep


# ---------- Panneaux latéraux ----------
wipe([(112, 512, 214, 542)], 'dark', thr=24)                        # « Romain »
wipe([(110, 556, 208, 600)], 'bright', thr=26)                      # pièce + 320
save('side-l', (0, 0, 304, 941))
wipe([(1356, 238, 1628, 618)], 'both', thr=24, grow=2, radius=4)     # barème de la maquette
save('side-r', (1322, 0, 1672, 941))

# ---------- Bandeau des scores ----------
save('band', (574, 146, 626, 240))


def shield_alpha(box, top=.06, waist=.52):
    """Masque d'un écu (chef droit un peu cintré, flancs droits, pointe)."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    m = np.zeros((h * 4, w * 4), np.uint8)
    W, H = w * 4, h * 4
    pts = [(0, int(H * top))]
    for i in range(0, 21):
        t = i / 20
        pts.append((int(W * t), int(H * top - np.sin(np.pi * t) * H * .03)))
    pts += [(W, int(H * waist))]
    for i in range(1, 21):
        t = i / 20
        x = W - (W / 2) * (1 - np.cos(np.pi / 2 * t))
        y = H * waist + (H * (1 - waist)) * np.sin(np.pi / 2 * t)
        pts.append((int(x), int(y)))
    for i in range(1, 21):
        t = i / 20
        x = (W / 2) * (1 - np.sin(np.pi / 2 * t))
        y = H - (H * (1 - waist)) * (1 - np.cos(np.pi / 2 * t))
        pts.append((int(x), int(y)))
    cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)
    return cv2.GaussianBlur(m, (0, 0), .6)


for name, box in (('shield-az', (386, 145, 460, 242)), ('shield-gu', (1205, 145, 1285, 242))):
    save(name, box, alpha=shield_alpha(box))

# ---------- Cases ----------
save('slot', (788, 670, 900, 775))

# ---------- Tapis de cuir : bord (moitié droite reflétée, intérieur transparent) + cuir en tuile + lion ----------
CX, X1, Y0, Y1 = 805, 1304, 244, 670
right = SRC[Y0:Y1, CX:X1]
tray = np.hstack([right[:, ::-1], right])
H, W = tray.shape[:2]
SL = 64  # tranche du border-image (px maquette)


def rrect_alpha(w, h, r, inset=0, feather=1.2):
    m = np.zeros((h * 4, w * 4), np.uint8)
    i, R = inset * 4, r * 4
    cv2.rectangle(m, (i + R, i), (w * 4 - i - R, h * 4 - i), 255, -1)
    cv2.rectangle(m, (i, i + R), (w * 4 - i, h * 4 - i - R), 255, -1)
    for cx, cy in ((i + R, i + R), (w * 4 - i - R, i + R), (i + R, h * 4 - i - R), (w * 4 - i - R, h * 4 - i - R)):
        cv2.circle(m, (cx, cy), R, 255, -1)
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)
    return cv2.GaussianBlur(m, (0, 0), feather)


al = rrect_alpha(W, H, 30, inset=2).astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W]
d = np.minimum.reduce([xx, W - 1 - xx, yy, H - 1 - yy]).astype(np.float32)
al *= np.clip((SL - d) / 18, 0, 1)  # l'intérieur s'efface : le cuir en tuile prend le relais
a = up(tray, 2)
A = cv2.resize(al, (a.shape[1], a.shape[0]))
cv2.imwrite(os.path.join(OUT, 'tapis-bord.webp'), np.dstack([a, A.astype(np.uint8)]), [cv2.IMWRITE_WEBP_QUALITY, 88])
cv2.imwrite(os.path.join(DBG, 'tapis-bord.png'), np.dstack([a, A.astype(np.uint8)]))

# cuir de l'intérieur : une zone sans dé, répétée en miroir (raccord invisible)
p = SRC[262:432, 1112:1236]
p = np.vstack([np.hstack([p, p[:, ::-1]]), np.hstack([p[::-1], p[::-1, ::-1]])])
cv2.imwrite(os.path.join(OUT, 'cuir.webp'), up(p, 2), [cv2.IMWRITE_WEBP_QUALITY, 84])

# lion d'après l'écu de gueules, frappé et doré dans le cuir (calque transparent)
sh = SRC[145:242, 1205:1285]
g = sh[..., 1].astype(np.float32)
m = np.zeros(g.shape, np.float32)
m[12:-14, 12:-12] = np.clip((g[12:-14, 12:-12] - 95) / 60, 0, 1)
m = cv2.resize(m, None, fx=6, fy=6, interpolation=cv2.INTER_CUBIC)
m = cv2.GaussianBlur(np.clip(m, 0, 1), (0, 0), 2)
n, lab, st, _ = cv2.connectedComponentsWithStats((m > .3).astype(np.uint8))
big = st[1:, cv2.CC_STAT_AREA].max()
keep = np.isin(lab, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > big * .08])
m *= cv2.dilate(keep.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32)
h, w = m.shape
noise = cv2.GaussianBlur(np.random.default_rng(3).random((h, w)).astype(np.float32), (0, 0), 4)
alpha = np.clip(m * (.55 + .45 * noise), 0, 1)
col = np.zeros((h, w, 3), np.float32)
col[:] = (62, 122, 172)  # BGR, or terni
col *= (.8 + .35 * noise)[..., None]
lion = np.dstack([np.clip(col, 0, 255), alpha * 255]).astype(np.uint8)
ys, xs = np.nonzero(alpha > .02)
lion = lion[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
cv2.imwrite(os.path.join(OUT, 'lion.webp'), lion, [cv2.IMWRITE_WEBP_QUALITY, 88])
cv2.imwrite(os.path.join(DBG, 'lion.png'), lion)

# ---------- Dés d'os : la face du « 1 » sert de modèle, on y pose les points ----------
FX0, FY0, F = 691, 685, 76
PC, PR = (730 - FX0, 719 - FY0), 8.5
face = SRC[FY0:FY0 + F, FX0:FX0 + F].copy()
pm = np.zeros((F, F), np.uint8)
cv2.circle(pm, PC, int(PR + 3), 255, -1)
blank = cv2.inpaint(face, pm, 6, cv2.INTER_LINEAR if False else cv2.INPAINT_TELEA)
Z = 3
blank = up(blank, Z).astype(np.float32)
src = up(face, Z).astype(np.float32)
S = F * Z
pa = np.zeros((S, S), np.float32)
cv2.circle(pa, (PC[0] * Z, PC[1] * Z), int((PR + 1.5) * Z), 1, -1)
pa = cv2.GaussianBlur(pa, (0, 0), 1.6 * Z / 2)
PIPS = {1: [(50, 50)], 2: [(28, 72), (72, 28)], 3: [(28, 72), (50, 50), (72, 28)],
        4: [(28, 28), (72, 28), (28, 72), (72, 72)], 5: [(28, 28), (72, 28), (50, 50), (28, 72), (72, 72)],
        6: [(28, 26), (72, 26), (28, 50), (72, 50), (28, 74), (72, 74)]}
# centre réel du dé (la face n'est pas tout à fait centrée dans la découpe)
CC = (PC[0] * Z, PC[1] * Z)
SPAN = 72 * Z  # largeur utile de la face, en px
fa = rrect_alpha(S, S, int(11 * Z), inset=int(2 * Z), feather=1.2)
for v, pts in PIPS.items():
    out = blank.copy()
    for (px, py) in pts:
        tx = int(CC[0] + (px - 50) / 88 * SPAN)
        ty = int(CC[1] + (py - 50) / 88 * SPAN)
        M = np.float32([[1, 0, tx - CC[0]], [0, 1, ty - CC[1]]])
        sp = cv2.warpAffine(src, M, (S, S), borderMode=cv2.BORDER_REFLECT)
        sa = cv2.warpAffine(pa, M, (S, S))[..., None]
        out = out * (1 - sa) + sp * sa
    out = np.clip(out, 0, 255).astype(np.uint8)
    cv2.imwrite(os.path.join(OUT, f'os-{v}.webp'), np.dstack([out, fa]), [cv2.IMWRITE_WEBP_QUALITY, 90])
    cv2.imwrite(os.path.join(DBG, f'os-{v}.png'), np.dstack([out, fa]))
