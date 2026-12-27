"""props.py｜人物、植栽、燈籠、器材"""
import math
from core import *

SKIN = '#e9b48c'
def person(s, x, y, rz=0, z=0, shirt='#f3f0e6', pants='#2f3d5c', hair='#231a16', arms=((.35, .9), (.35, .9)), walk=None, coat=False, apron=None, hat=None, bend=0, skirt=False, sit=False, k=1.36, bag=None, pony=None, shorts=False, shoes='#3a2a22', legs=None, sleeves=False, extra=None):
    """面向 -y；arms = ((前舉角, 手肘角) 左, 右)，單位弧度；walk = 步伐相位"""
    s.push(x, y, z, rz, k)
    ph = 0 if walk is None else walk
    sw = 0 if walk is None else math.sin(ph)
    bob = 0 if walk is None else abs(math.cos(ph)) * .03
    hipz = (.45 if sit else .78) + bob
    for i, sd in enumerate((-1, 1)):
        a = sw * sd * .55; hx = sd * .085
        if sit: kn = (hx, -.38, .45); ft = (hx, -.4, .06)
        else:
            lift = max(0, math.cos(ph) * sd) * .5 if walk is not None else 0
            kn = (hx, -math.sin(a) * .38 - lift * .1, hipz - math.cos(a) * .38)
            b = a - lift; ft = (hx, kn[1] - math.sin(b) * .36, max(.05, kn[2] - math.cos(b) * .36))
        leg = SKIN if skirt else pants
        s.tube('skin' if skirt else 'cloth', (hx, 0, hipz), kn, .085, .068, leg, 10, j=0); s.ball('skin' if skirt else 'cloth', kn, .068, leg, 10, j=0)
        bare = skirt or shorts; s.tube('skin' if bare and not legs else 'cloth', kn, ft, .068, .055, legs or (SKIN if bare else leg), 10, j=0)
        s.ball('cloth', (ft[0], ft[1] - .05, ft[2] - .005), (.062, .115, .05), shoes, 10)
    B = Matrix.Translation((0, 0, hipz)) @ Matrix.Rotation(bend, 4, 'X'); old = s.M; s.M = s.M @ B
    if skirt: s.lathe('cloth', (0, 0, 0), [(.235, -.24), (.2, -.1), (.14, .06)], pants, 16)
    else: s.ball('cloth', (0, 0, 0), (.15, .115, .1), pants, 14, j=0)
    body = '#f7f6f1' if coat else shirt
    s.lathe('cloth', (0, 0, 0), [(.1, -.02), (.15, 0), (.152, .12), (.17, .3), (.175, .4), (.13, .48), (.06, .52)], body, 18, sy=.72)
    if coat: s.lathe('cloth', (0, 0, 0), [(.21, -.36), (.18, -.15), (.162, .06)], body, 18, sy=.8)
    if apron:
        s.box('cloth', (0, -.128, .1), (.24, .02, .42), apron, j=0); s.box('cloth', (0, -.15, -.16), (.3, .02, .3), apron, r=(-.1, 0, 0), j=0)
    if bag: s.box('cloth', (0, .19, .24), (.27, .16, .36), bag, ch=.05); s.box('cloth', (0, .28, .16), (.2, .05, .16), shade(lin(bag), .8), ch=.02)
    for i, sd in enumerate((-1, 1)):
        a, e = arms[i]
        if walk is not None: a = -sw * sd * .6; e = .35
        sh = Vector((sd * .19, 0, .42)); el = sh + Vector((sd * .05, -math.sin(a) * .25, -math.cos(a) * .25)); hd = el + Vector((-sd * .04, -math.sin(a + e) * .23, -math.cos(a + e) * .23))
        s.ball('cloth', sh, .07, body, 10, j=0); s.tube('cloth', sh, el, .066, .055, body, 10, j=0)
        s.ball('cloth', el, .055, body, 8, j=0); lg = coat or sleeves; s.tube('cloth' if lg else 'skin', el, hd, .05, .042, body if lg else SKIN, 10, j=0); s.ball('skin', hd, .052, SKIN, 10, j=0)
    s.tube('skin', (0, 0, .48), (0, 0, .6), .055, .055, SKIN, 10, j=0)
    hz = .73; s.ball('skin', (0, -.01, hz), (.155, .15, .17), SKIN, 18, j=0)
    s.ball('cloth', (0, .025, hz + .03), (.172, .168, .178), hair, 18, j=0, z0=-.05, rot=(-.38, 0, 0)); s.ball('cloth', (0, .075, hz - .02), (.15, .1, .15), hair, 14, j=0)
    if pony:  # 兩邊的辮子，正面和戴帽子時也看得到
        for sd in (-1, 1): s.ball('cloth', (sd * .185, .02, hz - .13), (.045, .05, .13), hair, 12, j=0, rot=(0, -sd * .22, 0)); s.ball('ceramic', (sd * .168, .02, hz - .03), .032, '#d2503a', 8, j=0)
    elif skirt and pony is None: s.ball('cloth', (0, .19, hz + .02), (.06, .07, .13), hair, 10, j=0)
    for sd in (-1, 1): s.ball('ceramic', (sd * .058, -.148, hz + .0), (.018, .012, .027), '#1c1614', 8, j=0); s.ball('skin', (sd * .152, 0, hz), (.025, .035, .045), SKIN, 8, j=0)
    if hat == 'straw':
        s.lathe('cloth', (0, 0, hz + .06), [(.34, 0), (.2, .07), (.17, .1), (.12, .2), (.001, .22)], '#d9b368', 20)
    if hat == 'band': s.lathe('cloth', (0, 0, hz + .05), [(.176, 0), (.178, .05)], '#f4f1e8', 18)
    if hat == 'helmet': s.ball('ceramic', (0, 0, hz + .06), (.195, .2, .17), '#f0b429', 18, z0=0); s.lathe('ceramic', (0, -.01, hz + .055), [(.23, 0), (.19, .02)], '#f0b429', 18)
    if extra: extra(s, hz)
    s.M = old; s.pop()

def lantern(s, x, y, lights, z=0, h=1.0):
    """石座方燈籠"""
    s.push(x, y, z)
    s.box('stone', (0, 0, h * .3), (.44, .44, h * .6), '#a39c90', ch=.04); s.box('stone', (0, 0, h * .63), (.54, .54, .09), '#b3ac9f')
    b = h * .68
    s.box('paper', (0, 0, b + .22), (.27, .27, .38), '#ffb95c', j=0)
    for a in (-1, 1):
        for c in (-1, 1): s.box('wood', (a * .15, c * .15, b + .22), (.05, .05, .46), '#4a2e1c')
    for zz in (b + .02, b + .44): s.box('wood', (0, 0, zz), (.38, .38, .05), '#4a2e1c')
    s.box('wood', (0, -.145, b + .22), (.025, .02, .4), '#4a2e1c'); s.box('wood', (-.145, 0, b + .22), (.02, .025, .4), '#4a2e1c')
    s.lathe('tile', (0, 0, b + .46), [(.38, 0), (.36, .04), (.12, .2), (.001, .24)], '#4b5058', 4, rz=math.pi / 4)
    lights.append(s.pt((0, 0, b + .22))); s.pop()

def hang_lantern(s, x, y, z, lights, col='#ff9a4a', r=.17):
    s.lathe('paper', (x, y, z), [(.08, -.2), (r * .9, -.13), (r, 0), (r * .9, .13), (.08, .2)], col, 14, j=0)
    for zz in (-.21, .21): s.lathe('wood', (x, y, z + zz), [(.1, -.02), (.1, .02), (.001, .021)], '#3a2417', 12)
    s.tube('wood', (x, y, z + .2), (x, y, z + .4), .012, .012, '#3a2417', 6)
    lights.append(s.pt((x, y, z)))

def pot(s, x, y, r=.2, h=.34, col='#a8583a', z=0, water=None):
    s.lathe('ceramic', (x, y, z), [(r * .6, 0), (r * .95, h * .5), (r, h * .9), (r * 1.08, h), (r * .92, h), (r * .88, h * .85)], col, 18)
    s.lathe('water' if water else 'dirt', (x, y, z + h * .86), [(r * .9, 0), (.001, .001)], water or '#4a3525', 18)

def barrel(s, x, y, r=.32, h=.6, z=0, fill=None):
    for i in range(16):
        a = 2 * math.pi * i / 16; s.box('wood', (x + math.cos(a) * r, y + math.sin(a) * r, z + h / 2), (.05, r * .4, h), '#b07c45', r=(0, 0, a), ch=.008, j=.14)
    for zz in (.18, .78): s.ring('iron', (x, y, z + h * zz), r + .03, .014, '#5a5450', n=20, k=6)
    s.lathe('water' if fill else 'wood', (x, y, z + h * .86), [(r, 0), (.001, .001)], fill or '#8b5e33', 18)

def crate(s, x, y, w=.6, d=.6, h=.5, z=0, rz=0, col='#b98a55'):
    s.push(x, y, z, rz)
    n = 4
    for i in range(n):
        zz = h * (i + .5) / n
        for sd in (-1, 1): s.box('wood', (0, sd * d / 2, zz), (w, .03, h / n * .92), col); s.box('wood', (sd * w / 2, 0, zz), (.03, d, h / n * .92), col)
        s.box('wood', (w * ((i + .5) / n - .5), 0, h), (w / n * .92, d, .03), col)
    for a in (-1, 1):
        for b in (-1, 1): s.box('wood', (a * w / 2, b * d / 2, h / 2), (.07, .07, h + .02), shade(lin(col), .75))
    s.pop()

def table(s, x, y, w=2, d=.7, h=.72, rz=0, col='#a9743f', z=0):
    s.push(x, y, z, rz)
    for i in range(3): s.box('wood', (0, d * ((i + .5) / 3 - .5), h), (w, d / 3 * .97, .07), col)
    for a in (-1, 1):
        for b in (-1, 1): s.box('wood', (a * (w / 2 - .1), b * (d / 2 - .08), h / 2), (.08, .08, h), shade(lin(col), .7))
    s.box('wood', (0, 0, h * .3), (w - .2, .06, .06), shade(lin(col), .7)); s.pop()

def shelf(s, x, y, w=1.6, h=1.7, d=.34, rz=0, rows=3, fill='jars', col='#8a5a32', z=0):
    s.push(x, y, z, rz)
    for a in (-1, 1): s.box('wood', (a * w / 2, 0, h / 2), (.06, d, h), col)
    pal = ['#5d9b52', '#c9a13b', '#b5533a', '#4b86a8', '#8a6aa8', '#ddd2b4']
    for i in range(rows + 1):
        zz = .08 + (h - .12) * i / rows; s.box('wood', (0, 0, zz), (w, d, .05), col)
        if i == rows: continue
        xx = -w / 2 + .14
        while xx < w / 2 - .12:
            if fill == 'books':
                hh = R.uniform(.2, .32); s.box('cloth', (xx, 0, zz + .03 + hh / 2), (.06, d * .7, hh), R.choice(pal), ch=.006, j=.2); xx += .07
            elif fill == 'jars':
                hh = R.uniform(.16, .28); r = R.uniform(.055, .085); s.lathe('ceramic', (xx, 0, zz + .03), [(r * .8, 0), (r, hh * .3), (r, hh * .75), (r * .6, hh * .88), (r * .7, hh), (.001, hh)], R.choice(pal), 12, j=.15); xx += .2
            else: xx += 1
    s.pop()

def flask(s, x, y, z, col, kind='erl', k=1.0):
    if kind == 'erl': p = [(.11, 0), (.115, .02), (.035, .2), (.035, .29), (.045, .3)]; q = [(.1, .01), (.062, .11), (.001, .111)]
    elif kind == 'beaker': p = [(.09, 0), (.095, .01), (.095, .22), (.105, .235)]; q = [(.086, .01), (.086, .14), (.001, .141)]
    elif kind == 'round': p = [(.03, 0), (.1, .05), (.12, .12), (.1, .19), (.035, .24), (.035, .38), (.045, .39)]; q = [(.03, .01), (.09, .05), (.11, .12), (.001, .121)]
    else: p = [(.03, 0), (.035, .02), (.035, .3), (.042, .31)]; q = [(.028, .01), (.028, .18), (.001, .181)]
    s.lathe('glass', (x, y, z), [(r * k, h * k) for r, h in p], '#e6f4f7', 16, j=0); s.lathe('liquid', (x, y, z), [(r * k, h * k) for r, h in q], col, 16, j=0)

def microscope(s, x, y, z, rz=0, k=1.0):
    s.push(x, y, z, rz, k)
    s.box('iron', (0, 0, .03), (.2, .28, .06), '#30343c'); s.box('iron', (0, .1, .2), (.07, .07, .36), '#30343c', r=(.12, 0, 0)); s.box('iron', (0, -.02, .16), (.18, .16, .025), '#454b55')
    s.tube('metal', (0, -.05, .2), (0, .02, .5), .035, .035, '#d8c58a', 12); s.tube('iron', (0, .02, .5), (0, .035, .57), .028, .028, '#22252b', 12); s.tube('metal', (-.09, .1, .16), (.09, .1, .16), .035, .035, '#c9b16a', 12); s.pop()

def dna(s, x, y, z, h=2.2, r=.32, turns=1.6):
    n = 34; pr = None
    for i in range(n + 1):
        a = 2 * math.pi * turns * i / n; zz = z + h * i / n; p = (x + math.cos(a) * r, y + math.sin(a) * r, zz); q = (x - math.cos(a) * r, y - math.sin(a) * r, zz)
        if pr: s.tube('ceramic', pr[0], p, .05, .05, '#d2533f', 10, j=0); s.tube('ceramic', pr[1], q, .05, .05, '#3c7fb0', 10, j=0)
        if i % 2 == 0:
            m = (x, y, zz); s.tube('ceramic', p, m, .028, .028, '#eec24a', 8); s.tube('ceramic', m, q, .028, .028, '#6cae5b', 8)
        pr = (p, q)
    s.tube('stone', (x, y, z - .16), (x, y, z), .45, .4, '#a7a093', 20)

def balance(s, x, y, z, k=1.0, tilt=.12):
    s.push(x, y, z, 0, k); g = '#d9ae4c'
    s.box('wood', (0, 0, .04), (.7, .28, .08), '#5b3820'); s.tube('metal', (0, 0, .08), (0, 0, .75), .03, .022, g); s.ball('metal', (0, 0, .78), .045, g)
    dx = .38; dz = math.sin(tilt) * dx; s.tube('metal', (-dx, 0, .72 + dz), (dx, 0, .72 - dz), .018, .018, g)
    for sd, c in ((-1, '#c9a13b'), (1, '#b5533a')):
        zz = .72 - sd * dz
        for a in range(3): w = a * 2.1; s.tube('metal', (sd * dx, 0, zz), (sd * dx + math.cos(w) * .13, math.sin(w) * .13, zz - .42), .005, .005, g, 5)
        s.lathe('metal', (sd * dx, 0, zz - .45), [(.05, 0), (.13, .02), (.15, .05)], g, 18); s.tube('metal', (sd * dx, 0, zz - .43), (sd * dx, 0, zz - .3), .06, .06, c, 12)
    s.pop()

def armillary(s, x, y, z, r=.75):
    g = '#c99a3e'
    for i, rot in enumerate(((0, 0, 0), (1.57, 0, .3), (1.57, 0, 1.87), (.41, .1, 0), (1.1, .5, .5))): s.ring('metal', (x, y, z), r * (1 - .045 * i), .032, g, rot, 44, 8)
    s.ball('ceramic', (x, y, z), .2, '#3f7fae', 18); s.tube('metal', (x - .3, y, z - r - .1), (x + .3, y, z + r + .1), .014, .014, g)
    for a in range(4): w = a * 1.571 + .78; s.tube('metal', (x + math.cos(w) * r * .75, y + math.sin(w) * r * .75, 0 + z - r * 1.55), (x + math.cos(w) * r, y + math.sin(w) * r, z), .035, .025, g)
    s.tube('stone', (x, y, z - r * 1.75), (x, y, z - r * 1.52), r * 1.0, r * .92, '#a39c90', 24)

# ---- 植栽：先做幾種葉叢，再大量複製 ----
def blade(s, base, ang, L, w, up, col, bend=.9):
    """一片下垂的長葉"""
    d = Vector((math.cos(ang), math.sin(ang), 0)); side = Vector((-d.y, d.x, 0)); P = Vector(base); pts = []; e = up
    for i in range(4):
        t = i / 3; ww = w * (math.sin(math.pi * (.18 + .82 * t)) + .02); pts.append((P + side * ww, P - side * ww)); P = P + (d * math.cos(e) + Vector((0, 0, math.sin(e)))) * L / 3; e -= bend
    V = [tuple(s.M @ p) for q in pts for p in q]; s.buf('leaf').add(V, [[i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2] for i in range(3)], jit(lin(col), .2), V, True)

def leaflet(s, p, size, col, j=.22):
    n = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(.9, .8))).normalized(); t = n.orthogonal().normalized(); a = R.uniform(0, 6.28); t = Matrix.Rotation(a, 3, n) @ t; b = n.cross(t); p = Vector(p)
    q = [p - t * size, p + b * size * .5, p + t * size, p - b * size * .5]; V = [tuple(s.M @ x) for x in q]; s.buf('leaf').add(V, [[0, 1, 2, 3]], jit(lin(col), j), V)

def fern():
    s = Scene()
    for i in range(70):
        a = R.uniform(0, 6.28); u = R.uniform(.5, 1.35); blade(s, (R.gauss(0, .1), R.gauss(0, .1), 0), a, R.uniform(.45, .8), R.uniform(.025, .045), u, R.choice(['#7ea63a', '#94b843', '#5f8c34', '#a8c456']), R.uniform(.45, .8))
    return s
def bamboo():
    s = Scene()
    for i in range(9):
        x, y = R.gauss(0, .3), R.gauss(0, .3); h = R.uniform(1.8, 3); tx, ty = x + R.gauss(0, .25), y + R.gauss(0, .25); s.tube('wood', (x, y, 0), (tx, ty, h), .035, .02, '#8aa04a', 8)
        for k in range(46):
            t = R.uniform(.3, 1.05); blade(s, (x + (tx - x) * t, y + (ty - y) * t, h * t), R.uniform(0, 6.28), R.uniform(.35, .6), .026, R.uniform(-.1, .9), R.choice(['#8fb03f', '#a5c04c', '#6d9437', '#bccb5e']), .5)
    return s
def bush(cols):
    s = Scene()
    for i in range(900):
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), abs(R.gauss(0, 1)))).normalized(); r = R.uniform(.78, 1) + .1 * math.sin(d.x * 7) * math.cos(d.y * 6); leaflet(s, (d.x * r * .5, d.y * r * .5, d.z * r * .55), R.uniform(.04, .07), R.choice(cols))
    s.ball('dirt', (0, 0, 0), (.36, .36, .42), '#2f3a1c', 12, z0=0); return s
def tree(cols, h=3.4, r=1.5, n=5200, size=(.05, .09)):
    s = Scene(); tips = []
    def grow(p, d, L, rad, dep):
        q = p + d * L; s.tube('wood', p, q, rad, rad * .68, '#6b5240', 9)
        if dep == 0: tips.append(q); return
        if dep < 2: tips.append(q)
        for k in range(3 if dep > 1 else 2): grow(q, (d + Vector((R.gauss(0, .55), R.gauss(0, .55), R.uniform(-.1, .35)))).normalized(), L * R.uniform(.6, .8), rad * .66, dep - 1)
    grow(Vector((0, 0, 0)), Vector((.12, .05, 1)).normalized(), h * .38, .16, 3)
    for i in range(n):
        t = R.choice(tips); leaflet(s, (t.x + R.gauss(0, r * .24), t.y + R.gauss(0, r * .24), t.z + R.gauss(.08, r * .13)), R.uniform(*size), R.choice(cols))
    return s

LIB = {}
def init_plants():
    hid = bpy.data.collections.new('lib')
    G = ['#6f9a3a', '#86ad42', '#577f30', '#9dbb52']; RD = ['#c8452e', '#dc6038', '#a93426', '#e67f4a']; PK = ['#f3bccb', '#f8d3dc', '#ea9fb5', '#fbe6ea']
    mk = {'fern': [fern() for _ in range(3)], 'bamboo': [bamboo() for _ in range(2)], 'bush': [bush(G), bush(G)], 'azalea': [bush(G + ['#d8507c', '#e879a0'])], 'maple': [tree(RD, 2.9, 1.6), tree(RD + ['#e39a4a'], 2.6, 1.5)], 'green': [tree(G, 3.4, 1.9, 6000), tree(G, 3, 1.7)], 'pine': [tree(['#4d7435', '#5d8640', '#3f632c'], 2.8, 1.5, 7000, (.03, .1))], 'cherry': [tree(PK, 3.6, 2, 7500, (.04, .075))]}
    for n, L in mk.items():
        LIB[n] = []
        for i, s in enumerate(L):
            c = bpy.data.collections.new(f'{n}{i}'); s.objects(n, c); LIB[n].append(c)
def plant(s, kind, x, y, k=1, z=0):
    e = bpy.data.objects.new(kind, None); e.instance_type = 'COLLECTION'; e.instance_collection = R.choice(LIB[kind])
    e.matrix_world = s.M @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(R.uniform(0, 6.28), 4, 'Z') @ Matrix.Scale(k * R.uniform(.9, 1.12), 4); bpy.context.scene.collection.objects.link(e)
