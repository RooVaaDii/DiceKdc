"""Illustrations du « cabinet » (enluminures, arcade, plaques, écus…) en SVG.

Étape 1 de `npm run art` : écrit tools/art/out/svg/*.svg ; render.cjs les passe ensuite en images (img/cab/).
Tout est dessiné ici, à la main : aucune image externe.
"""
import math, os, random

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out', 'svg')
os.makedirs(OUT, exist_ok=True)
FLEUR = open(os.path.join(HERE, '..', '..', 'img', 'ui', 'fleur.svg')).read().split('<path d="')[1].split('"')[0]

INK = '#24140a'
RED, RED_HI = '#b3261e', '#e0584a'
BLUE, BLUE_HI = '#2a4fae', '#6d93e0'
GREEN, GREEN_HI = '#2f6b3c', '#6fae6a'
WHITE = '#f6f0e2'

GOLD = '''<linearGradient id="{id}" x1="0" y1="0" x2="{x2}" y2="1">
<stop offset="0" stop-color="#fff4c4"/><stop offset=".22" stop-color="#ebbd55"/><stop offset=".48" stop-color="#9a6516"/>
<stop offset=".7" stop-color="#f4d070"/><stop offset="1" stop-color="#7a4d10"/></linearGradient>'''


def svg(w, h, body, defs=''):
    g = GOLD.format(id='gv', x2='0') + GOLD.format(id='gh', x2='1')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{g}{defs}</defs>{body}</svg>'


def P(pts):
    return 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts)


def pol(cx, cy, r, a):
    return cx + math.cos(a) * r, cy + math.sin(a) * r


def spiral(cx, cy, r0, a0, turns, sign, shrink=.8, n=48):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append(pol(cx, cy, r0 * (1 - t * shrink), a0 + sign * t * turns * 2 * math.pi))
    return out


def gold_line(d, w=2.6, ink=5):
    return (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{ink}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="none" stroke="url(#gv)" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')


# ---------- motifs d'enluminure ----------

def rose(x, y, r, col, hi, rot):
    o = []
    for layer, (rr, c, off) in enumerate(((r, col, 0), (r * .66, hi, 36))):
        for k in range(5):
            a = math.radians(rot + off + k * 72)
            px, py = pol(x, y, rr * .55, a)
            o.append(f'<path d="M{x:.1f},{y:.1f} Q{pol(x, y, rr * 1.15, a - .55)[0]:.1f},{pol(x, y, rr * 1.15, a - .55)[1]:.1f} {pol(x, y, rr, a)[0]:.1f},{pol(x, y, rr, a)[1]:.1f} '
                     f'Q{pol(x, y, rr * 1.15, a + .55)[0]:.1f},{pol(x, y, rr * 1.15, a + .55)[1]:.1f} {x:.1f},{y:.1f}Z" fill="{c}" stroke="{INK}" stroke-width="1"/>')
            if layer == 0:
                ex, ey = pol(x, y, rr * .85, a)
                o.append(f'<path d="M{px:.1f},{py:.1f} L{ex:.1f},{ey:.1f}" stroke="{WHITE}" stroke-width=".8" opacity=".75"/>')
    o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r * .28:.1f}" fill="url(#gv)" stroke="{INK}" stroke-width="1"/>')
    for k in range(6):
        dx, dy = pol(x, y, r * .14, k * math.pi / 3)
        o.append(f'<circle cx="{dx:.1f}" cy="{dy:.1f}" r=".9" fill="{INK}"/>')
    return ''.join(o)


def bell(x, y, r, ang, col, hi):
    """Fleur en clochette (ancolie) vue de profil."""
    a = math.radians(ang)
    ux, uy = math.cos(a), math.sin(a)
    nx, ny = -uy, ux
    tip = (x + ux * r * 1.6, y + uy * r * 1.6)
    l = (tip[0] + nx * r * .9, tip[1] + ny * r * .9)
    rr = (tip[0] - nx * r * .9, tip[1] - ny * r * .9)
    m = (x + ux * r * 1.25, y + uy * r * 1.25)
    d = (f'M{x:.1f},{y:.1f} Q{x + nx * r * .7:.1f},{y + ny * r * .7:.1f} {l[0]:.1f},{l[1]:.1f} '
         f'L{m[0]:.1f},{m[1]:.1f} L{rr[0]:.1f},{rr[1]:.1f} Q{x - nx * r * .7:.1f},{y - ny * r * .7:.1f} {x:.1f},{y:.1f}Z')
    o = f'<path d="{d}" fill="{col}" stroke="{INK}" stroke-width="1.1" stroke-linejoin="round"/>'
    o += f'<path d="M{x + nx * r * .2:.1f},{y + ny * r * .2:.1f} Q{x + ux * r + nx * r * .45:.1f},{y + uy * r + ny * r * .45:.1f} {l[0] - ux * r * .3:.1f},{l[1] - uy * r * .3:.1f}" fill="none" stroke="{hi}" stroke-width="1.6" opacity=".9"/>'
    for s in (-1, 0, 1):
        sx, sy = m[0] + nx * r * .35 * s, m[1] + ny * r * .35 * s
        o += f'<path d="M{sx:.1f},{sy:.1f} l{ux * r * .7:.1f},{uy * r * .7:.1f}" stroke="url(#gv)" stroke-width="1.2"/><circle cx="{sx + ux * r * .75:.1f}" cy="{sy + uy * r * .75:.1f}" r="1.3" fill="url(#gv)"/>'
    return o


def acanthus(x, y, ang, L, col, hi, side):
    """Feuille d'acanthe : lobée, bicolore, avec reflets blancs et pointe enroulée."""
    a = math.radians(ang)
    ux, uy = math.cos(a), math.sin(a)
    nx, ny = -uy * side, ux * side
    pts_out, pts_in = [], []
    for i in range(0, 21):
        t = i / 20
        w = math.sin(math.pi * t) ** .8 * L * .32 * (1 + .25 * math.sin(t * math.pi * 6))
        cx, cy = x + ux * L * t + nx * L * .18 * math.sin(math.pi * t), y + uy * L * t + ny * L * .18 * math.sin(math.pi * t)
        pts_out.append((cx + nx * w, cy + ny * w))
        pts_in.append((cx - nx * w * .55, cy - ny * w * .55))
    tip = pts_out[-1]
    d = P(pts_out + pts_in[::-1]) + 'Z'
    o = f'<path d="{d}" fill="{col}" stroke="{INK}" stroke-width="1.1" stroke-linejoin="round"/>'
    light = P(pts_out[2:18] + [(x + ux * L * t + nx * L * .18 * math.sin(math.pi * t), y + uy * L * t + ny * L * .18 * math.sin(math.pi * t)) for t in [i / 20 for i in range(17, 1, -1)]]) + 'Z'
    o += f'<path d="{light}" fill="{hi}" opacity=".85"/>'
    for t in (.3, .5, .7):
        px, py = x + ux * L * t + nx * L * .18 * math.sin(math.pi * t), y + uy * L * t + ny * L * .18 * math.sin(math.pi * t)
        o += f'<path d="M{px:.1f},{py:.1f} l{nx * L * .16 + ux * L * .05:.1f},{ny * L * .16 + uy * L * .05:.1f}" stroke="{WHITE}" stroke-width=".9" opacity=".85" stroke-linecap="round"/>'
    sp = spiral(tip[0] - nx * L * .08, tip[1] - ny * L * .08, L * .09, math.atan2(ny, nx), .9, side, .7, 14)
    o += f'<path d="{P(sp)}" fill="none" stroke="{INK}" stroke-width="2.2" stroke-linecap="round"/><path d="{P(sp)}" fill="none" stroke="{hi}" stroke-width="1" stroke-linecap="round"/>'
    return o


def filigree(x, y, r, a0, sign):
    sp = spiral(x, y, r, a0, 1.1, sign, .85, 30)
    o = f'<path d="{P(sp)}" fill="none" stroke="{WHITE}" stroke-width=".9" opacity=".8"/>'
    for k in range(4, 30, 6):
        o += f'<circle cx="{sp[k][0]:.1f}" cy="{sp[k][1]:.1f}" r=".9" fill="{WHITE}" opacity=".8"/>'
    return o


def bezant(x, y, r=2.4):
    return (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="url(#gv)" stroke="{INK}" stroke-width=".8"/>'
            + ''.join(f'<path d="M{pol(x, y, r + 2, a)[0]:.1f},{pol(x, y, r + 2, a)[1]:.1f} L{pol(x, y, r + 4.5, a)[0]:.1f},{pol(x, y, r + 4.5, a)[1]:.1f}" stroke="{INK}" stroke-width=".8" stroke-linecap="round"/>'
                      for a in (0, math.pi / 2, math.pi, 3 * math.pi / 2)))


def rinceaux(w, h, seed=1, ground='#1b2964', dense=1.0, diaper=True):
    random.seed(seed)
    out = []
    if ground != 'none':
        out.append(f'<rect width="{w}" height="{h}" fill="{ground}"/>')
        out.append(f'<rect width="{w}" height="{h}" fill="url(#vig)"/>')
    if diaper:
        for yy in range(6, h, 12):
            for xx in range(6 if (yy // 12) % 2 else 12, w, 12):
                out.append(f'<path d="M{xx},{yy - 1.6} L{xx + 1.6},{yy} L{xx},{yy + 1.6} L{xx - 1.6},{yy}Z" fill="#d6aa4e" opacity=".28"/>')
    stems, front, back = [], [], []
    vertical = h >= w
    if vertical:
        main = [(w / 2 + math.sin(y / h * math.pi * 2.4 + seed) * w * .2, y) for y in range(-10, h + 11, 3)]
    else:
        main = [(x, h / 2 + math.sin(x / w * math.pi * 2.4 + seed) * h * .18) for x in range(-10, w + 11, 3)]
    stems.append(main)
    side = 1
    t = random.uniform(.04, .1)
    k = 0
    while t < .98:
        i = min(len(main) - 2, int(t * len(main)))
        sx, sy = main[i]
        span = (w if vertical else h)
        r = random.uniform(.2, .26) * span * dense
        if vertical:
            cx, cy = sx + side * r * 1.05, sy - r * .25
        else:
            cx, cy = sx - r * .25, sy + side * r * 1.05
        a0 = math.atan2(sy - cy, sx - cx)
        sp = spiral(cx, cy, r, a0, .9, -side if vertical else side, .78)
        stems.append([(sx, sy)] + sp)
        ex, ey = sp[-1]
        kind = k % 3
        if kind == 0:
            front.append(rose(ex, ey, r * .55, RED if random.random() < .7 else BLUE, RED_HI if random.random() < .7 else BLUE_HI, random.uniform(0, 72)))
        elif kind == 1:
            ang = math.degrees(math.atan2(sp[-1][1] - sp[-4][1], sp[-1][0] - sp[-4][0]))
            front.append(bell(ex, ey, r * .42, ang, BLUE, BLUE_HI))
        else:
            front.append(rose(ex, ey, r * .45, WHITE, '#f9e9b8', random.uniform(0, 72)))
        for j, q in ((10, 0), (24, 1)):
            px, py = sp[j]
            qx, qy = sp[j + 1]
            ang = math.degrees(math.atan2(qy - py, qx - px)) + (60 if q == 0 else -50) * side
            col, hi = random.choice(((BLUE, BLUE_HI), (GREEN, GREEN_HI), (RED, RED_HI), (BLUE, BLUE_HI)))
            back.append(acanthus(px, py, ang, r * random.uniform(.7, .95), col, hi, side))
        back.append(filigree(cx + side * r * .2, cy + r * .1, r * .45, a0 + math.pi, side))
        side = -side
        k += 1
        t += r * 1.35 / (h if vertical else w)
    out += back
    out.append(''.join(gold_line(P(p)) for p in stems))
    out += front
    for _ in range(int(w * h / 1900)):
        out.append(bezant(random.uniform(8, w - 8), random.uniform(8, h - 8)))
    vig = ('<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/>'
           '<stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>')
    return svg(w, h, ''.join(out), vig)


# ---------- écus ----------
SHIELD = 'M6 4H94V46C94 80 72 98 50 108 28 98 6 80 6 46Z'


def shield(field, charge, uid):
    defs = (f'<linearGradient id="{uid}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{field[0]}"/><stop offset="1" stop-color="{field[1]}"/></linearGradient>'
            f'<radialGradient id="{uid}l" cx=".3" cy=".18" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>'
            f'<clipPath id="{uid}c"><path d="{SHIELD}"/></clipPath>')
    damask = ''.join(f'<path d="M{x} {y} q4 -6 8 0 q-4 6 -8 0Z" fill="#000" opacity=".08"/>' for x in range(4, 100, 14) for y in range(10, 110, 14))
    body = (f'<path d="{SHIELD}" fill="{INK}" transform="translate(0 3)" opacity=".5"/>'
            f'<path d="{SHIELD}" fill="url(#{uid}f)"/>'
            f'<g clip-path="url(#{uid}c)">{damask}{charge}<path d="{SHIELD}" fill="url(#{uid}l)"/></g>'
            f'<path d="{SHIELD}" fill="none" stroke="{INK}" stroke-width="9"/>'
            f'<path d="{SHIELD}" fill="none" stroke="url(#gh)" stroke-width="5.5"/>'
            f'<path d="{SHIELD}" fill="none" stroke="#fff6d0" stroke-width=".8" opacity=".5" transform="translate(50 56) scale(.9) translate(-50 -56)"/>')
    return svg(100, 112, body, defs)


def cross_fleury():
    return ('<g fill="url(#gv)" stroke="#24140a" stroke-width="2" stroke-linejoin="round">'
            '<path d="M44 22H56V44H76V56H56V86H44V56H24V44H44Z"/>'
            '<path d="M50 8C43 13 41 19 44 24H56C59 19 57 13 50 8Z M43 16C38 14 34 18 37 22 M57 16C62 14 66 18 63 22"/>'
            '<path d="M50 100C43 95 41 89 44 84H56C59 89 57 95 50 100Z"/>'
            '<path d="M12 50C17 43 23 41 26 44V56C23 59 17 57 12 50Z"/>'
            '<path d="M88 50C83 43 77 41 74 44V56C77 59 83 57 88 50Z"/></g>'
            '<path d="M47 26V84 M28 47H72" stroke="#fff4c4" stroke-width="1.2" opacity=".7"/>')


def tower():
    return ('<g fill="url(#gv)" stroke="#24140a" stroke-width="2" stroke-linejoin="round">'
            '<path d="M26 32H34V38H40V32H46V38H54V32H60V38H66V32H74V48H68V84H78V92H22V84H32V48H26Z"/>'
            '<path d="M44 92V76C44 70 56 70 56 76V92Z" fill="#24140a"/>'
            '<rect x="46" y="52" width="8" height="12" rx="4" fill="#24140a"/></g>'
            '<path d="M35 48V84 M27 34V46" stroke="#fff4c4" stroke-width="1.2" opacity=".7"/>')


# ---------- miniature : château sous un ciel d'or ----------

def tree(x, y, s, c1='#2f5a26', c2='#5d8f3c'):
    return (f'<g transform="translate({x} {y}) scale({s})" stroke="{INK}" stroke-width="1.2">'
            f'<path d="M0 0V-14" stroke-width="2.2"/>'
            f'<circle cx="0" cy="-24" r="13" fill="{c1}"/><circle cx="-4" cy="-28" r="7" fill="{c2}" stroke="none"/>'
            f'<path d="M-8 -20q3 2 6 0 M2 -30q3 2 6 0 M-2 -14q3 2 6 0" fill="none" stroke="#1b3a14" stroke-width=".9"/></g>')


def miniature(w=200, h=300):
    b = [f'<rect width="{w}" height="{h}" fill="url(#sky)"/>']
    # diapré d'or : losanges
    for yy in range(0, 150, 16):
        for xx in range(0, w + 16, 16):
            b.append(f'<path d="M{xx} {yy}L{xx + 8} {yy + 8}L{xx} {yy + 16}L{xx - 8} {yy + 8}Z" fill="none" stroke="#e7c46a" stroke-width=".6" opacity=".45"/>')
            b.append(f'<circle cx="{xx}" cy="{yy + 8}" r="1.3" fill="#f0d27a" opacity=".8"/>')
    for cx, cy, s in [(40, 64, 1), (156, 44, .8), (118, 96, .55)]:
        b.append(f'<g transform="translate({cx} {cy}) scale({s})" fill="#f6f1e6" stroke="{INK}" stroke-width="1.2">'
                 '<path d="M-36 8C-40 -4 -26 -10 -18 -4C-14 -16 6 -18 10 -6C18 -12 34 -6 30 6C40 8 38 18 28 18H-30C-42 18 -44 10 -36 8Z"/>'
                 '<path d="M-24 6C-20 0 -12 0 -10 4 M2 -2C6 -6 14 -4 16 2" fill="none" stroke="#9fb3cf"/></g>')
    for bx, by in [(70, 40), (84, 34), (140, 80)]:
        b.append(f'<path d="M{bx - 5} {by}q2.5 -3 5 0q2.5 -3 5 0" fill="none" stroke="{INK}" stroke-width="1.2"/>')
    b.append(f'<path d="M0 136C30 118 54 126 80 116C112 104 150 120 {w} 108V{h}H0Z" fill="#7d97b8" stroke="{INK}" stroke-width="1.2"/>')
    b.append(f'<path d="M0 156C40 136 70 148 100 138C130 128 170 140 {w} 132V{h}H0Z" fill="#6f8f6a" stroke="{INK}" stroke-width="1.3"/>')
    c = [f'<g stroke="{INK}" stroke-width="1.3" stroke-linejoin="round">']
    c.append('<path d="M66 166V118H136V166Z" fill="#ddd3bb"/><path d="M118 118H136V166H118Z" fill="#b9ad92"/>')
    for x0 in range(66, 136, 7):
        c.append(f'<rect x="{x0}" y="112" width="4.5" height="7" fill="#ddd3bb"/>')
    for tx, ty, tw, th in [(56, 96, 20, 72), (124, 88, 22, 80), (90, 70, 20, 64)]:
        c.append(f'<rect x="{tx}" y="{ty}" width="{tw}" height="{th}" fill="#e8dfca"/>')
        c.append(f'<rect x="{tx + tw * .62}" y="{ty}" width="{tw * .38}" height="{th}" fill="#c3b79c" stroke="none"/>')
        c.append(f'<rect x="{tx}" y="{ty}" width="{tw}" height="{th}" fill="none"/>')
        c.append(f'<path d="M{tx - 4} {ty}L{tx + tw / 2} {ty - 32}L{tx + tw + 4} {ty}Z" fill="#b02c20"/>')
        c.append(f'<path d="M{tx + tw / 2} {ty - 32}L{tx + tw + 4} {ty}H{tx + tw / 2 + 4}Z" fill="#7d1a12" stroke="none"/>')
        c.append(f'<path d="M{tx + tw / 2} {ty - 32}V{ty - 46}"/>')
        c.append(f'<path d="M{tx + tw / 2} {ty - 46}L{tx + tw / 2 + 13} {ty - 42}L{tx + tw / 2} {ty - 37}Z" fill="#2f56b0"/>')
        c.append(f'<rect x="{tx + tw / 2 - 2.5}" y="{ty + 14}" width="5" height="9" rx="2.5" fill="{INK}"/>')
        c.append(f'<rect x="{tx + tw / 2 - 2.5}" y="{ty + 34}" width="5" height="8" rx="2.5" fill="{INK}"/>')
    c.append('<path d="M92 166V146C92 136 110 136 110 146V166Z" fill="#3a2414"/>')
    c.append('<path d="M95 150H107 M95 156H107 M95 162H107 M98 142V166 M104 142V166" stroke="#8a6a3a" stroke-width=".8"/>')
    for yy in range(126, 166, 8):
        for xx in range(70 + (yy // 8 % 2) * 6, 116, 12):
            c.append(f'<path d="M{xx} {yy}h6" stroke="#a89c80" stroke-width=".7"/>')
    c.append('</g>')
    b += c
    b.append(f'<path d="M0 192C50 168 90 184 120 172C150 162 180 170 {w} 162V{h}H0Z" fill="#4f7a34" stroke="{INK}" stroke-width="1.4"/>')
    b.append(f'<path d="M101 166C98 190 70 210 84 236C96 260 140 268 130 {h}H160C170 270 120 250 116 230C112 208 116 186 109 166Z" fill="#d8c69a" stroke="{INK}" stroke-width="1.2"/>')
    b.append(f'<path d="M0 238C60 220 100 240 {w} 214V{h}H0Z" fill="#3e6a2a" stroke="{INK}" stroke-width="1.4" opacity=".92"/>')
    b += [tree(24, 190, .9), tree(178, 176, .8), tree(40, 262, 1.25), tree(170, 250, 1.1, '#355f2a', '#6a9a44')]
    random.seed(4)
    for _ in range(40):
        x, y = random.uniform(5, w - 5), random.uniform(205, h - 6)
        col = random.choice([WHITE, '#c0392b', '#e7c46a', '#f6f0e2'])
        b.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="1.9" fill="{col}" stroke="{INK}" stroke-width=".4"/>')
    for x in range(4, w, 9):
        b.append(f'<path d="M{x} {h}q2 -8 4 -12 M{x + 3} {h}q-1 -6 1 -9" fill="none" stroke="#1f3f14" stroke-width="1"/>')
    defs = ('<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#172d74"/><stop offset=".5" stop-color="#3c63b3"/><stop offset="1" stop-color="#a9c0df"/></linearGradient>')
    return svg(w, h, ''.join(b), defs)


# ---------- arcade gothique ----------

def quatrefoil(cx, cy, r, fill):
    lobes = ''.join(f'<circle cx="{cx + dx:.1f}" cy="{cy + dy:.1f}" r="{r:.1f}"/>' for dx, dy in [(-r, 0), (r, 0), (0, -r), (0, r)])
    return (f'<g fill="{fill}" stroke="{INK}" stroke-width="{r * .9:.1f}">{lobes}</g><g fill="{fill}">{lobes}</g>'
            f'<g fill="none" stroke="url(#gh)" stroke-width="{r * .4:.1f}">{lobes}</g>'
            f'<circle cx="{cx}" cy="{cy}" r="{r * .55:.1f}" fill="url(#gv)" stroke="{INK}" stroke-width="1"/>')


def arcade(w=1280, h=96, step=80):
    b = []
    spring = 62
    for i in range(-1, w // step + 2):
        x0, x1 = i * step, (i + 1) * step
        r = step * .92
        apex = (x0 + x1) / 2
        hgt = math.sqrt(r * r - (step / 2) ** 2)
        ay = spring - (hgt - (r - step))
        d = f'M{x0} {h - 12} V{spring} A{r:.1f} {r:.1f} 0 0 1 {apex:.1f} {ay:.1f} A{r:.1f} {r:.1f} 0 0 1 {x1} {spring} V{h - 12}'
        b.append(f'<path d="{d}" fill="url(#niche)"/>')
        # trilobe intérieur
        ir = step * .19
        cy = spring - 6
        tri = (f'M{x0 + 8} {spring + 6} V{cy} A{ir} {ir} 0 0 1 {apex - ir * .9:.1f} {cy - ir * .9:.1f} '
               f'A{ir * .9:.1f} {ir * .9:.1f} 0 0 1 {apex + ir * .9:.1f} {cy - ir * .9:.1f} A{ir} {ir} 0 0 1 {x1 - 8} {cy} V{spring + 6}')
        b.append(gold_line(tri, 1.8, 4))
        b.append(gold_line(d, 3.4, 7))
        # pinacle entre deux arcs
        b.append(f'<path d="M{x0 - 4} {spring - 2} L{x0} {spring - 26} L{x0 + 4} {spring - 2}Z" fill="url(#gv)" stroke="{INK}" stroke-width="1.4"/>')
        b.append(f'<circle cx="{x0}" cy="{spring - 29}" r="3" fill="url(#gv)" stroke="{INK}" stroke-width="1.2"/>')
        b.append(quatrefoil(apex, spring + 10, 6.5, RED if i % 2 else BLUE))
    for y, sw in [(4, 7), (h - 7, 12)]:
        b.append(f'<rect x="-2" y="{y - sw / 2}" width="{w + 4}" height="{sw}" fill="url(#gv)" stroke="{INK}" stroke-width="1.6"/>')
    b.append(f'<path d="M0 {h - 7} H{w}" stroke="#fff4c4" stroke-width="1" opacity=".7"/>')
    for x in range(0, w, 16):
        b.append(f'<circle cx="{x + 8}" cy="{h - 7}" r="2" fill="url(#gv)" stroke="{INK}" stroke-width=".8"/>')
    defs = ('<linearGradient id="niche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/>'
            '<stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>')
    return svg(w, h, ''.join(b), defs)


# ---------- onglets ----------

def tab(on, w=140, h=86):
    P_ = f'M8 {h - 4} V40 Q8 12 {w / 2} 4 Q{w - 8} 12 {w - 8} 40 V{h - 4} Z'
    inner = f'M17 {h - 12} V42 Q17 21 {w / 2} 14 Q{w - 17} 21 {w - 17} 42 V{h - 12} Z'
    fill = 'url(#tn)' if on else 'url(#tw)'
    body = (f'<path d="{P_}" fill="{INK}" transform="translate(0 3)" opacity=".5"/>'
            f'<path d="{P_}" fill="url(#gv)" stroke="{INK}" stroke-width="2"/>'
            f'<path d="{inner}" fill="{fill}" stroke="{INK}" stroke-width="1.6"/>'
            f'<path d="M22 {h - 16} V44 Q22 26 {w / 2} 19 Q{w - 22} 26 {w - 22} 44" fill="none" stroke="{"#8fa8e8" if on else "#8a6436"}" stroke-width="1" opacity=".55"/>')
    if on:
        body += ''.join(f'<path d="M{x} {y}l2 3l-2 3l-2 -3Z" fill="#d6aa4e" opacity=".35"/>' for x in range(30, w - 20, 16) for y in range(28, h - 16, 14))
        body += f'<path d="M{w / 2 - 15} {h - 5} L{w / 2} {h + 8} L{w / 2 + 15} {h - 5}Z" fill="url(#gv)" stroke="{INK}" stroke-width="1.6"/>'
    body += f'<circle cx="{w / 2}" cy="8.5" r="3.2" fill="url(#gv)" stroke="{INK}" stroke-width="1.2"/>'
    defs = ('<linearGradient id="tn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a60bb"/><stop offset=".6" stop-color="#1d3274"/><stop offset="1" stop-color="#111c45"/></linearGradient>'
            '<linearGradient id="tw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d2e17"/><stop offset="1" stop-color="#1c1008"/></linearGradient>')
    return svg(w, h + 10, body, defs)


# ---------- plaques (boutons) ----------

def plaque_pointed(w, h, grad, uid):
    """Grande plaque à pointes : 9-slice en CSS (pointes = bords gauche/droit)."""
    m = h / 2
    Pp = f'M4 {m} L40 6 H{w - 40} L{w - 4} {m} L{w - 40} {h - 6} H40 Z'
    I = f'M22 {m} L49 15 H{w - 49} L{w - 22} {m} L{w - 49} {h - 15} H49 Z'
    I2 = f'M28 {m} L52 19 H{w - 52} L{w - 28} {m} L{w - 52} {h - 19} H52 Z'
    body = (f'<path d="{Pp}" fill="{INK}" transform="translate(0 3)" opacity=".6"/>'
            f'<path d="{Pp}" fill="url(#gv)" stroke="{INK}" stroke-width="2"/>'
            f'<path d="M40 9 H{w - 40}" stroke="#fff4c4" stroke-width="1.2" opacity=".8"/>'
            f'<path d="{I}" fill="url(#{uid})" stroke="{INK}" stroke-width="2"/>'
            f'<path d="{I2}" fill="none" stroke="url(#gh)" stroke-width="1" opacity=".75"/>'
            f'<path d="M52 21 H{w - 52}" stroke="#fff" stroke-width="1" opacity=".22"/>')
    for x, s in ((14, 1), (w - 14, -1)):
        body += (f'<g transform="translate({x} {m})"><circle r="6.5" fill="url(#gv)" stroke="{INK}" stroke-width="1.5"/><circle r="2.2" fill="{INK}"/></g>'
                 f'<path d="M{x + s * 10} {m - 13} q{s * 8} -8 {s * 18} -6" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
                 f'<path d="M{x + s * 10} {m - 13} q{s * 8} -8 {s * 18} -6" fill="none" stroke="url(#gv)" stroke-width="2" stroke-linecap="round"/>'
                 f'<path d="M{x + s * 10} {m + 13} q{s * 8} 8 {s * 18} 6" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
                 f'<path d="M{x + s * 10} {m + 13} q{s * 8} 8 {s * 18} 6" fill="none" stroke="url(#gv)" stroke-width="2" stroke-linecap="round"/>')
    return body


def plaque(kind, w=320, h=84):
    grads = {
        'navy': ('#4065c0', '#22397a', '#111d45'),
        'crimson': ('#c8443a', '#8a1d16', '#4e0c08'),
        'slate': ('#62574c', '#3e352d', '#241d17'),
    }[kind]
    defs = (f'<linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{grads[0]}"/>'
            f'<stop offset=".5" stop-color="{grads[1]}"/><stop offset="1" stop-color="{grads[2]}"/></linearGradient>')
    return svg(w, h, plaque_pointed(w, h, 'pl', 'pl'), defs)


def plaque_flat(w=200, h=64):
    Pp = f'M12 4 H{w - 12} L{w - 4} 12 V{h - 12} L{w - 12} {h - 4} H12 L4 {h - 12} V12 Z'
    I = f'M16 10 H{w - 16} L{w - 10} 16 V{h - 16} L{w - 16} {h - 10} H16 L10 {h - 16} V16 Z'
    body = (f'<path d="{Pp}" fill="url(#gv)" stroke="{INK}" stroke-width="2"/>'
            f'<path d="M12 7 H{w - 12}" stroke="#fff4c4" stroke-width="1" opacity=".8"/>'
            f'<path d="{I}" fill="url(#sl)" stroke="{INK}" stroke-width="1.6"/>'
            f'<path d="M18 15 H{w - 18}" stroke="#d8cab0" stroke-width="1" opacity=".3"/>'
            + ''.join(f'<circle cx="{x}" cy="{y}" r="2.4" fill="url(#gv)" stroke="{INK}" stroke-width=".8"/>' for x in (17, w - 17) for y in (17, h - 17)))
    defs = '<linearGradient id="sl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f544a"/><stop offset=".5" stop-color="#3c332b"/><stop offset="1" stop-color="#251e18"/></linearGradient>'
    return svg(w, h, body, defs)


# ---------- rubans, lettrines, bourse, emblème ----------

def ribbon(w=250, h=54):
    body = (f'<path d="M2 16 H34 V50 H2 L14 33Z M{w - 2} 16 H{w - 34} V50 H{w - 2} L{w - 14} 33Z" fill="url(#rd)" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>'
            f'<path d="M24 42 L34 50 V42Z M{w - 24} 42 L{w - 34} 50 V42Z" fill="#6e5432" stroke="{INK}" stroke-width="1.2"/>'
            f'<path d="M24 4 C80 10 {w - 80} 10 {w - 24} 4 V42 C{w - 80} 48 80 48 24 42Z" fill="url(#rv)" stroke="{INK}" stroke-width="2"/>'
            f'<path d="M30 9 C80 14 {w - 80} 14 {w - 30} 9 M30 37 C80 42 {w - 80} 42 {w - 30} 37" fill="none" stroke="#a88a58" stroke-width="1" opacity=".7"/>')
    defs = ('<linearGradient id="rv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf0d4"/><stop offset=".55" stop-color="#e8d3a6"/><stop offset="1" stop-color="#c4a470"/></linearGradient>'
            '<linearGradient id="rd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9ad7c"/><stop offset="1" stop-color="#8f7348"/></linearGradient>')
    return svg(w, h, body, defs)


def lettrine_frame(s=80):
    """Cadre de lettrine (la lettre est posée par-dessus en CSS, dans la police gothique)."""
    random.seed(21)
    o = [f'<rect x="3" y="3" width="{s - 6}" height="{s - 6}" fill="#1b2964" stroke="{INK}" stroke-width="2"/>']
    for yy in range(8, s - 4, 8):
        for xx in range(8 + (yy // 8 % 2) * 4, s - 4, 8):
            o.append(f'<circle cx="{xx}" cy="{yy}" r=".8" fill="#d6aa4e" opacity=".5"/>')
    for (cx, cy, a, sg) in [(s * .24, s * .26, 0, 1), (s * .76, s * .74, math.pi, 1)]:
        sp = spiral(cx, cy, s * .17, a, .9, sg, .8, 30)
        o.append(f'<path d="{P(sp)}" fill="none" stroke="#e7b950" stroke-width="1.4"/>')
        o.append(rose(sp[-1][0], sp[-1][1], s * .06, WHITE, '#f9e9b8', 0))
    o.append(f'<rect x="3" y="3" width="{s - 6}" height="{s - 6}" fill="none" stroke="url(#gh)" stroke-width="4"/>')
    o.append(f'<rect x="3" y="3" width="{s - 6}" height="{s - 6}" fill="none" stroke="{INK}" stroke-width="1"/>')
    return svg(s, s, ''.join(o))


def bourse(w=190, h=210):
    body = (f'<ellipse cx="{w / 2 + 6}" cy="{h - 18}" rx="{w * .42}" ry="16" fill="#000" opacity=".5" filter="url(#bl)"/>'
            f'<path d="M60 70 C20 90 8 150 30 180 C50 205 140 210 165 180 C188 150 176 96 128 70 Z" fill="url(#lb)" stroke="{INK}" stroke-width="2.4" filter="url(#grain)"/>'
            f'<path d="M60 70 C20 90 8 150 30 180 C50 205 140 210 165 180 C188 150 176 96 128 70 Z" fill="none" stroke="#c9955a" stroke-width="1.4" stroke-dasharray="5 4" opacity=".55" transform="translate(97 140) scale(.9) translate(-97 -140)"/>'
            f'<path d="M58 72 C50 50 40 34 30 22 C50 30 64 26 76 18 C86 30 100 32 116 22 C122 34 132 42 150 40 C138 50 130 60 128 72 Z" fill="url(#lb2)" stroke="{INK}" stroke-width="2.2" filter="url(#grain)"/>'
            f'<path d="M56 74 C80 84 108 84 130 72" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>'
            f'<path d="M56 74 C80 84 108 84 130 72" fill="none" stroke="#c19760" stroke-width="3.5" stroke-linecap="round"/>'
            f'<path d="M126 74 C140 96 150 110 146 134 M120 78 C128 104 128 120 122 142" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M126 74 C140 96 150 110 146 134 M120 78 C128 104 128 120 122 142" fill="none" stroke="#c19760" stroke-width="2.6" stroke-linecap="round"/>'
            f'<circle cx="147" cy="138" r="5.5" fill="url(#gv)" stroke="{INK}" stroke-width="1.5"/><circle cx="122" cy="146" r="5.5" fill="url(#gv)" stroke="{INK}" stroke-width="1.5"/>'
            f'<g fill="none" stroke="{INK}" stroke-width="1.6" opacity=".55"><path d="M70 92 C64 120 70 150 84 176"/><path d="M98 90 C100 126 96 156 104 190"/><path d="M48 36 C56 50 60 60 62 70"/><path d="M90 30 C92 44 94 56 94 76"/></g>'
            f'<g fill="none" stroke="#e8b07a" stroke-width="1.3" opacity=".4"><path d="M74 94 C68 120 74 150 88 174"/><path d="M40 110 C36 140 44 160 56 176"/><path d="M52 40 C58 52 62 60 64 68"/></g>')
    defs = ('<radialGradient id="lb" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#a0623a"/><stop offset=".6" stop-color="#6a3519"/><stop offset="1" stop-color="#3a1a0a"/></radialGradient>'
            '<radialGradient id="lb2" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#ad6e42"/><stop offset="1" stop-color="#4e260f"/></radialGradient>'
            '<filter id="bl"><feGaussianBlur stdDeviation="6"/></filter>'
            '<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="multiply"/></filter>')
    return svg(w, h, body, defs)


def embleme(w=200, h=240):
    """Fleur de lys dorée au fer dans le cuir : sillon sombre + dorure usée."""
    body = (f'<g transform="scale(2)"><path d="{FLEUR}" fill="#1a0a04" opacity=".55" transform="translate(.8 1.4)" filter="url(#soft)"/>'
            f'<path d="{FLEUR}" fill="url(#gv)" filter="url(#worn)"/></g>')
    defs = ('<filter id="soft"><feGaussianBlur stdDeviation="1.2"/></filter>'
            '<filter id="worn" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="8" result="n"/>'
            '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.7" result="m"/>'
            '<feComposite in="SourceGraphic" in2="m" operator="in" result="g"/>'
            '<feGaussianBlur in="SourceAlpha" stdDeviation="1" result="b"/>'
            '<feSpecularLighting in="b" surfaceScale="2.5" specularConstant=".8" specularExponent="20" lighting-color="#fff0c0" result="s"><fePointLight x="-150" y="-250" z="200"/></feSpecularLighting>'
            '<feComposite in="s" in2="g" operator="in" result="s2"/>'
            '<feComposite in="g" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".6" k4="0"/></filter>')
    return svg(w, h, body, defs)


def band(w=200, h=64):
    """Bandeau des scores : émail bleu nuit à pointes, filets d'or (9-slice : pointes de 16 px)."""
    m = h / 2
    Pp = f'M2 {m} L16 4 H{w - 16} L{w - 2} {m} L{w - 16} {h - 4} H16 Z'
    I = f'M10 {m} L20 9 H{w - 20} L{w - 10} {m} L{w - 20} {h - 9} H20 Z'
    body = (f'<path d="{Pp}" fill="url(#gv)" stroke="{INK}" stroke-width="2"/>'
            f'<path d="{I}" fill="url(#bn)" stroke="{INK}" stroke-width="1.6"/>'
            f'<path d="M20 12 H{w - 20}" stroke="#7d9ae0" stroke-width="1" opacity=".35"/>'
            f'<path d="M16 6.5 H{w - 16}" stroke="#fff4c4" stroke-width="1" opacity=".7"/>')
    defs = ('<linearGradient id="bn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b4794"/>'
            '<stop offset=".45" stop-color="#172a63"/><stop offset="1" stop-color="#0b1534"/></linearGradient>')
    return svg(w, h, body, defs)


FILES = {
    'band.svg': band(),
    'rinc-v.svg': rinceaux(194, 240, 5, dense=.78),
    'rinc-h.svg': rinceaux(240, 92, 3, dense=.85),
    'rinc-parch.svg': rinceaux(222, 220, 13, ground='none', diaper=False),
    'miniature.svg': miniature(),
    'shield-az.svg': shield(('#3a62c4', '#14286a'), cross_fleury(), 'a'),
    'shield-gu.svg': shield(('#c8352a', '#6e100c'), tower(), 'b'),
    'arcade.svg': arcade(),
    'tab.svg': tab(False), 'tab-on.svg': tab(True),
    'plaque-navy.svg': plaque('navy'), 'plaque-crimson.svg': plaque('crimson'), 'plaque-slate.svg': plaque_flat(),
    'ribbon.svg': ribbon(), 'lettrine.svg': lettrine_frame(),
    'bourse.svg': bourse(), 'embleme.svg': embleme(),
}

if __name__ == '__main__':
    for k, v in FILES.items():
        open(os.path.join(OUT, k), 'w').write(v)
    print(len(FILES), 'svg')
