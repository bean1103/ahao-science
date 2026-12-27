"""town.py｜開頂街町：六棟探究實作屋、街道、背景民宅。python town.py land|port 每公尺像素 取樣數 輸出檔名（取樣數 0 只算位置）"""
import sys, json, math
from core import *
from props import *
import props
W, D = 7.0, 8.0
HB, HF = 2.8, 1.5       # 後牆、前牆高度
s = Scene(); LAMPS = []; FIRES = []
BOOKS = [('g7-1', '#3f8f6b', 'wood'), ('g7-2', '#5fa35b', 'build'), ('g8-1', '#2f6f9f', 'stone'), ('g8-2', '#c8722f', 'brick'), ('g9-1', '#6d54a0', 'dark'), ('g9-2', '#b84a4a', 'build')]

def wall(x0, y0, x1, y1, h, st, inn):
    """inn: 室內側方向 (+1/-1，沿牆法線)"""
    L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); s.push(x0, y0, 0, a)
    if st in ('wood', 'dark'):
        post = '#7b4d2a' if st == 'wood' else '#4a3022'; pl = '#efe3c6' if st == 'wood' else '#dcdce6'; bd = '#b37a42' if st == 'wood' else '#6a4630'
        s.box('plaster', (L / 2, 0, h / 2), (L, .14, h), pl, ch=.005, j=.02)
        lo = min(h - .2, 1.05); n = max(1, round(L / .26))
        for i in range(n):
            for sd in (-1, 1): s.box('wood', (L * (i + .5) / n, sd * .09, lo / 2), (L / n * .95, .05, lo), bd, j=.13)
        for sd in (-1, 1): s.box('wood', (L / 2, sd * .1, lo + .03), (L, .08, .09), post)
        m = max(1, round(L / 1.75))
        for i in range(m + 1): s.box('wood', (L * i / m, 0, h / 2), (.17, .28, h), post)
        s.box('wood', (L / 2, 0, h + .03), (L + .25, .4, .14), shade(lin(post), 1.25))
    elif st == 'stone' or st == 'brick':
        rh = .3 if st == 'stone' else .15; bw = .55 if st == 'stone' else .34; full = h if st == 'stone' else h
        split = h if h < 2 else 1.25
        s.box('plaster', (L / 2, 0, h / 2), (L, .16, h), '#e9e0cc' if st == 'stone' else '#e8dcc6', ch=.005, j=.02)
        k = 0
        while (k + .5) * rh < split:
            x = -(k % 2) * bw / 2
            while x < L:
                w = bw * R.uniform(.8, 1.2) if st == 'stone' else bw; a0 = max(0, x); a1 = min(L, x + w)
                if a1 - a0 > .05:
                    c = R.choice(['#a49c8f', '#8f887d', '#b5ad9e', '#99907f']) if st == 'stone' else R.choice(['#b4583a', '#a34a31', '#c46a46'])
                    s.box('stone', ((a0 + a1) / 2, 0, (k + .5) * rh), (a1 - a0 - .02, .32 + R.uniform(0, .05), rh - .02), c, ch=.03 if st == 'stone' else .012)
                x += w
            k += 1
        if h > 2:
            m = max(1, round(L / 1.75))
            for i in range(m + 1): s.box('wood', (L * i / m, 0, (h + split) / 2), (.15, .26, h - split), '#5b3a24')
        c = 0
        while c < L - .01:
            w = min(L - c, R.uniform(.6, .9)); s.box('stone', (c + w / 2, 0, h + .05), (w - .015, .46, .14), '#bdb5a6', ch=.03); c += w
    s.pop()

def gate(st, col, open_=True):
    post = {'wood': '#6e4325', 'dark': '#432b1f', 'stone': '#4f3320', 'brick': '#54331f', 'build': '#a8743f'}[st]; g = 1.05
    for sd in (-1, 1): s.box('wood', (sd * g, -D / 2, 1.15), (.26, .34, 2.3), post)
    s.box('wood', (0, -D / 2, 2.3), (2.9, .36, .2), post); s.box('wood', (0, -D / 2, 1.93), (2.1, .16, .1), post)
    if st != 'build':
        n = 5  # 門簾（素面，不寫字）
        for i in range(n): s.box('cloth', ((i - 2) * .4, -D / 2 - .04, 1.62), (.375, .02, .56), col, r=(R.uniform(-.06, .06), 0, 0), ch=.004, j=.05)
        for i in (1, 3): s.box('cloth', ((i - 2) * .4, -D / 2 - .056, 1.62), (.12, .012, .12), '#f3ead2', r=(0, .78, 0), ch=.002, j=0)
        # 屋瓦小門簷
        for i in range(12): s.tube('tile', (-1.55 + i * .282, -D / 2 - .5, 2.4), (-1.55 + i * .282, -D / 2 + .02, 2.62), .1, .1, '#59616b', 8, j=.12); s.tube('tile', (-1.55 + i * .282, -D / 2 + .5, 2.4), (-1.55 + i * .282, -D / 2 - .02, 2.62), .1, .1, '#59616b', 8, j=.12)
        s.box('tile', (0, -D / 2, 2.52), (3.3, .8, .06), '#434a53'); s.box('tile', (0, -D / 2, 2.72), (3.4, .2, .14), '#6a727c', ch=.05)
        for sd in (-1, 1): hang_lantern(s, sd * 1.32, -D / 2 - .33, 1.95, LAMPS, '#ff8a3c')
    for i in range(3): s.box('stone', (0, -D / 2 - .35 - i * .3, .15 - i * .055), (2.3 + i * .25, .32, .3 - i * .11), '#b0a898', ch=.03)
    for sd in (-1, 1): lantern(s, sd * 1.75, -D / 2 - .85, LAMPS)

def shell(st, col):
    x, y = W / 2, D / 2; ff = 'stone' if st in ('stone', 'brick') else 'wood'
    s.box('stone', (0, 0, .03), (W + .5, D + .5, .16), '#9c9588')
    if ff == 'wood':
        n = 26
        for i in range(n):
            yy = -y + D * (i + .5) / n; c = R.uniform(-1.6, 1.6); base = '#a8703c' if st == 'wood' else '#8a5c3a' if st == 'dark' else '#c39358'
            for a, b in ((-x, c), (c, x)): s.box('wood', ((a + b) / 2, yy, .12), (b - a - .015, D / n - .012, .08), base, ch=.008, j=.14)
    else:
        n = 9; m = 11
        for i in range(n):
            for j in range(m): s.box('stone', (-x + W * (i + .5) / n, -y + D * (j + .5) / m, .12), (W / n - .025, D / m - .025, .08), '#a69f93' if st == 'stone' else R.choice(['#b98d6b', '#a98161', '#c39a78']), ch=.02, j=.1)
    if st == 'build': return
    wall(-x, y, x, y, HB, st, -1); wall(x, -y, x, y, HB, st, 1)
    wall(-x, -y, -x, y, HF, st, 1)
    wall(-x, -y, -1.1, -y, HF, st, 1); wall(1.1, -y, x, -y, HF, st, 1)
    for a, b in ((-x, -y), (-x, y), (x, -y), (x, y)):
        h = HF + .25 if b < 0 and a < 0 else HB + .2; s.box('wood' if ff == 'wood' else 'stone', (a, b, h / 2), (.36, .36, h), '#6a4327' if st == 'wood' else '#432b1f' if st == 'dark' else '#a39b8d', ch=.04)
    # 前牆的透光格窗
    for sd in (-1, 1):
        s.box('paper', (sd * 2.35, -y - .19, .86), (.85, .03, .5), '#ffc873', j=0)
        for i in range(6): s.box('wood', (sd * 2.35 - .4 + i * .16, -y - .215, .86), (.035, .04, .54), '#4a2e1c')
        for zz in (.6, .86, 1.12): s.box('wood', (sd * 2.35, -y - .215, zz), (.95, .045, .045), '#4a2e1c')

F = .16  # 室內地面
def window(x, w=1.2, side=False):
    """後牆／右牆的格窗"""
    s.push(*( (W / 2 - .1, x, 0, -math.pi / 2) if side else (x, D / 2 - .1, 0, 0)))
    s.box('paper', (0, 0, 1.95), (w, .04, .75), '#ffe2ab', j=0)
    n = round(w / .17)
    for i in range(n + 1): s.box('wood', (-w / 2 + w * i / n, -.04, 1.95), (.03, .05, .78), '#5b3a24')
    for zz in (1.57, 1.95, 2.33): s.box('wood', (0, -.04, zz), (w + .08, .06, .05), '#5b3a24')
    s.pop()
def chart(x, z, w, h, col, side=False, kind=0):
    """牆上的掛圖"""
    s.push(*((W / 2 - .14, x, 0, -math.pi / 2) if side else (x, D / 2 - .14, 0, 0)))
    s.box('cloth', (0, 0, z), (w, .02, h), '#f2e7c8', ch=.003, j=.02)
    for sd in (-1, 1): s.tube('wood', (-w / 2 - .05, 0, z + sd * h / 2), (w / 2 + .05, 0, z + sd * h / 2), .025, .025, '#5b3a24', 8)
    if kind == 0:
        s.lathe('cloth', (0, 0, 0), [(0, 0), (0, 0)], col, 3)
        for i in range(6): a = i * 1.047; s.ball('cloth', (math.cos(a) * w * .22, -.015, z + math.sin(a) * w * .22), (w * .1, .008, w * .1), col, 10, j=.2)
        s.ball('cloth', (0, -.015, z), (w * .1, .01, w * .1), '#e9b83c', 10)
    elif kind == 1:
        for i in range(5): s.box('cloth', (0, -.015, z + h * (.34 - i * .16)), (w * (.7 - .1 * (i % 3)), .01, h * .06), col, ch=.002, j=.2)
    else:
        for i in range(3): s.ring('cloth', (0, -.015, z), w * (.12 + .11 * i), .012, col, (1.571, 0, 0), 26, 5)
        s.ball('cloth', (0, -.015, z), (w * .07, .01, w * .07), '#d9792e', 10)
    s.pop()

def bio():
    window(-1.9); window(1.6); chart(-.2, 1.95, .9, 1, '#4f8c4a'); chart(1.6, 1.95, 1.0, .95, '#b5533a', True, 2); window(-1.4, 1.2, True)
    shelf(s, -2.4, 3.55, 1.7, 1.45, z=F); shelf(s, 3.2, 2.7, 1.8, 1.7, rz=-math.pi / 2, z=F)
    table(s, .3, 1.9, 2.8, .85, z=F)
    for i, x in enumerate((-.65, .3, 1.25)): microscope(s, x, 1.95, F + .76, rz=.1, k=1.35)
    person(s, -.62, 2.75, 0, F, coat=True, arms=((.9, .7), (.9, .7)), bend=.25); person(s, 1.25, 2.72, .1, F, shirt='#f3f0e6', skirt=True, pants='#2c4a6e', arms=((.9, .7), (.8, .9)), bend=.2)
    # 水族箱
    s.push(-2.55, .9, F); table(s, 0, 0, 1.4, .75, .6); s.box('water', (0, 0, .9), (1.2, .6, .5), '#4d9fb5', j=0); s.box('glass', (0, 0, .93), (1.26, .66, .6), '#dff3f5', j=0)
    for i in range(5): s.ball('ceramic', (R.uniform(-.45, .45), R.uniform(-.2, .2), 1.16), (.09, .04, .03), '#f08a35', 8)
    s.pop()
    # 種植區
    s.push(2.2, -1.9, F)
    for i in range(3):
        s.box('wood', (0, (i - 1) * .75, .16), (1.9, .55, .3), '#93602f'); s.box('dirt', (0, (i - 1) * .75, .3), (1.78, .44, .06), '#4a3525')
        for k in range(5): plant(s, 'fern' if i != 1 else 'azalea', -.72 + k * .36, (i - 1) * .75, .42 if i != 1 else .3, .32)
    s.pop()
    person(s, .55, -1.9, 1.35, F, shirt='#5b9a6a', arms=((1.1, .3), (.9, .5)), apron='#e8dcc0', bend=.15, hat='straw')
    s.tube('metal', (.98, -1.98, F + .85), (.98, -1.98, F + 1.08), .12, .11, '#7ba7a0', 14); s.tube('metal', (1.05, -1.98, F + .92), (1.36, -2, F + 1.14), .025, .035, '#7ba7a0', 8)
    for p in ((-2.9, -2.9, .26), (-2.2, -3.2, .2), (-2.95, -2.1, .2)): pot(s, p[0], p[1], p[2], .38, z=F); plant(s, 'bush', p[0], p[1], p[2] * 2.3, F + .34)
    pot(s, 2.9, .3, .26, .44, '#5a7f8f', F); plant(s, 'bamboo', 2.9, .3, .55, F + .38)
    person(s, -1.55, -1.2, .5, F, shirt='#f3f0e6', bag='#d2643c', arms=((.5, 1.2), (.4, .4)))

def physics():
    window(-1.9); window(1.9); chart(0, 2, 1, .9, '#2f6f9f', kind=2); chart(-1.2, 1.95, 1, .95, '#c8722f', True, 1); shelf(s, 3.2, 1.8, 1.7, 1.6, rz=-math.pi / 2, z=F)
    # 爐台
    s.push(-2.35, 3.0, F)
    for k in range(4):
        for i in range(3): s.box('stone', (-.5 + i * .5, 0, .14 + k * .27), (.48, 1.2, .25), '#8d867a', j=.12)
    s.box('dirt', (0, -.61, .5), (.7, .06, .5), '#1a1210'); s.box('fire', (0, -.63, .34), (.5, .06, .1), '#ff3c08', j=0)
    for i in range(7): s.ball('fire', (R.uniform(-.24, .24), -.64, .42 + R.uniform(0, .16)), (.05, .04, R.uniform(.07, .13)), R.choice(['#ff4a08', '#ff7410', '#ffa21c']), 8)
    FIRES.append(s.pt((0, -.65, .5))); s.box('stone', (0, .1, 1.5), (.75, .7, .9), '#978f82'); s.box('stone', (0, .1, 2.5), (.55, .55, 1.3), '#a39b8d'); s.box('stone', (0, .1, 3.15), (.75, .75, .14), '#b5ad9e'); s.pop()
    # 天平大桌
    table(s, .35, 1.7, 2.4, .9, z=F, col='#8f5f36'); balance(s, .35, 1.7, F + .76, 1.35)
    flask(s, -.55, 1.45, F + .76, '#3aa0d8', 'erl', 1.2); flask(s, 1.28, 1.5, F + .76, '#e8a02c', 'round', 1.1)
    person(s, .35, 2.7, 0, F, coat=True, hair='#4a3a30', arms=((1.0, .8), (1.0, .7)), bend=.15)
    # 光學台：蠟燭、透鏡、紙屏
    s.push(1.75, -1.35, F, .0); table(s, 0, 0, 2.7, .6, .7, col='#a9743f'); s.box('metal', (0, 0, .78), (2.4, .07, .04), '#c9b16a')
    s.tube('ceramic', (-1, 0, .78), (-1, 0, 1.05), .045, .045, '#f4eee0', 12); s.ball('fire', (-1, 0, 1.13), (.035, .035, .075), '#ffb347', 10); LAMPS.append(s.pt((-1, 0, 1.13)))
    s.ring('metal', (-.1, 0, 1.1), .2, .025, '#c9a13b', (0, 1.571, 0), 28); s.ball('glass', (-.1, 0, 1.1), (.05, .19, .19), '#cfeaf5', 18); s.tube('metal', (-.1, 0, .78), (-.1, 0, .9), .02, .02, '#c9a13b')
    s.box('cloth', (.85, 0, 1.08), (.03, .5, .5), '#fbf8ee', j=0); s.box('wood', (.85, 0, .8), (.12, .5, .05), '#5b3a24'); s.pop()
    person(s, 1.6, -.5, 0, F, shirt='#f3f0e6', pants='#2f3d5c', arms=((.9, .6), (.7, .9)), bend=.25); person(s, .1, -2.2, 2.4, F, skirt=True, pants='#2c4a6e', arms=((.3, 1.6), (.2, .3)), bag='#3f77a8')
    # 藥瓶桌
    s.push(-2.45, -.2, F, math.pi / 2); table(s, 0, 0, 2.6, .8)
    for i, (k, c) in enumerate((('beaker', '#48b07c'), ('erl', '#e35f8c'), ('tube', '#f2c230'), ('tube', '#e8542c'), ('tube', '#7a5fd0'), ('round', '#34b3c9'), ('beaker', '#4a78d8'))): flask(s, -1.05 + i * .33, R.uniform(-.14, .14), .76, c, k, 1.25)
    s.pop(); person(s, -1.55, -.35, 1.45, F, coat=True, arms=((1.2, .5), (.9, .8)), bend=.12)
    barrel(s, -2.8, -3.1, .34, .62, F, '#4d9fb5'); crate(s, -1.95, -3.25, .6, .6, .5, F, .15); crate(s, 2.8, -3.2, .75, .6, .55, F, -.1); crate(s, 2.75, -3.15, .5, .45, .4, F + .57, .2)

def sky_():
    window(-2.1); window(2.1); chart(0, 1.95, 1.4, 1.1, '#3a4a86', kind=2); chart(1.9, 2, 1, .9, '#6d54a0', True, 1); window(-.2, 1.3, True)
    armillary(s, -1.7, 2.1, F + 1.45, .85); person(s, -.35, 2.3, -1.4, F, coat=True, hair='#8c8780', arms=((1.3, .3), (.4, .4)))
    # 斜面小車
    s.push(1.35, 2.55, F); s.box('wood', (0, 0, .62), (3, .55, .07), '#b98448', r=(0, .24, 0)); s.box('wood', (-1.3, 0, .47), (.1, .5, .94), '#6a4630'); s.box('wood', (-.2, 0, .32), (.1, .5, .64), '#6a4630')
    s.push(-.55, 0, .86); s.M = s.M @ Matrix.Rotation(.24, 4, 'Y'); s.box('wood', (0, 0, .08), (.5, .3, .12), '#c94f3a')
    for a in (-1, 1):
        for b in (-1, 1): s.tube('iron', (a * .16, b * .15, 0), (a * .16, b * .2, 0), .08, .08, '#2b2f36', 14)
    s.pop(); s.pop(); person(s, 1.0, 1.55, math.pi, F, shirt='#f3f0e6', arms=((1.3, .4), (.6, .7)))
    # 大單擺
    s.push(-2.1, -1.2, F)
    for a in (-1, 1):
        for b in (-1, 1): s.tube('wood', (a * .85, b * .45, 0), (a * .8, 0, 2.1), .055, .05, '#8f5f36', 10)
    s.tube('wood', (-1, 0, 2.1), (1, 0, 2.1), .06, .06, '#8f5f36', 12)
    for i in range(3): x = -.45 + i * .45; dy = (-.5, 0, .28)[i]; s.tube('metal', (x, 0, 2.08), (x, dy, .75 + abs(dy) * .2), .01, .01, '#d8d2c0', 6); s.ball('metal', (x, dy, .65 + abs(dy) * .2), .14, '#d9ae4c', 18)
    s.pop(); person(s, -.75, -1.6, 1.4, F, skirt=True, pants='#2c4a6e', arms=((1.4, .1), (.3, .5)))
    # 日地月模型桌
    s.push(1.95, -1.5, F); s.lathe('wood', (0, 0, 0), [(.45, 0), (.12, .1), (.12, .6), (1.05, .66), (1.05, .74), (.001, .741)], '#7d5230', 32)
    s.ball('paper', (0, 0, 1.08), .22, '#ffc04d', 20, j=0); LAMPS.append(s.pt((0, 0, 1.08))); s.tube('metal', (0, 0, .74), (0, 0, .88), .03, .03, '#c9a13b')
    s.ring('metal', (0, 0, .98), .72, .012, '#d9ae4c'); s.ball('ceramic', (.62, -.37, 1.0), .14, '#3b86c8', 18); s.ball('ceramic', (.83, -.5, 1.06), .055, '#e8e4d8', 12); s.ball('ceramic', (-.6, .4, .98), .09, '#d2693f', 14); s.pop()
    person(s, 1.75, -.15, 0, F, shirt='#f3f0e6', arms=((1.1, .5), (.4, .6)), bend=.1); person(s, 3.0, -2.6, 2.3, F, shirt='#f3f0e6', bag='#8a6aa8', arms=((.4, 1.1), (.4, .4)))
    crate(s, -2.9, -3.2, .6, .55, .5, F, .1); 
    for i, (x, r, c) in enumerate(((-2.1, .2, '#b7a58c'), (-1.65, .15, '#7a6a72'), (-2.0, .12, '#c98f5a'))): s.ball('stone', (x, -3.3 + i * .16, F + r * .8), (r * 1.2, r, r), c, 9)

def scaffold(x0, y0, x1, y1, h):
    n = max(1, round(math.hypot(x1 - x0, y1 - y0) / 1.7)); c = '#c2a35a'; dx, dy = (x1 - x0), (y1 - y0)
    for i in range(n + 1):
        x, y = x0 + dx * i / n, y0 + dy * i / n; s.tube('wood', (x, y, 0), (x + R.uniform(-.04, .04), y, h + R.uniform(.1, .5)), .05, .04, c, 9, j=.12)
    for z in (h * .36, h * .72, h): s.tube('wood', (x0 - dx * .04, y0 - dy * .04, z), (x1 + dx * .04, y1 + dy * .04, z), .04, .04, c, 9, j=.12)
    for i in range(n): a, b = i / n, (i + 1) / n; s.tube('wood', (x0 + dx * a, y0 + dy * a, .1), (x0 + dx * b, y0 + dy * b, h * .72), .03, .03, c, 8, j=.12)
def logs(x, y, n, L, rz=0, square=True, col='#cf9e62'):
    s.push(x, y, F, rz); z = 0; k = n
    while k > 0:
        for i in range(k): s.box('wood', ((R.uniform(-.1, .1)), (i - (k - 1) / 2) * .24, z + .11), (L, .22, .2), col, j=.12)
        z += .21; k -= 1
    s.pop()
def frame(walls):
    x, y = W / 2, D / 2; c = '#c08a4e'
    P = [(-x, -y), (-1.1, -y), (1.1, -y), (x, -y), (x, -y / 3), (x, y / 3), (x, y), (x / 3, y), (-x / 3, y), (-x, y), (-x, y / 3), (-x, -y / 3)]
    for a, b in P: h = HB if (b > 3.9 or a > 3.4) else HF; s.box('wood', (a, b, h / 2), (.2, .2, h), c)
    for zz in (HB, 1.35): s.box('wood', (0, y, zz), (W + .5, .18, .17), c); s.box('wood', (x, 0, zz), (.18, D + .5, .17), c)
    s.box('wood', (-x, 0, HF), (.18, D + .3, .15), c)
    for sd in (-1, 1): s.box('wood', (sd * (x + 1.1) / 2, -y, HF), (x - 1.1, .18, .15), c)
    for (x0, y0, x1, y1, h) in walls:  # 已經釘好的牆板
        L = math.hypot(x1 - x0, y1 - y0); n = round(L / .27); s.push(x0, y0, 0, math.atan2(y1 - y0, x1 - x0))
        for i in range(n): s.box('wood', (L * (i + .5) / n, 0, h / 2), (L / n * .94, .06, h * (1 if i < n * .8 else R.uniform(.5, .9))), '#d8ab6c', j=.13)
        s.pop()
def sawhorse(x, y, rz):
    s.push(x, y, F, rz)
    for a in (-.6, .6):
        for b in (-1, 1): s.tube('wood', (a, b * .28, 0), (a, 0, .62), .035, .035, '#9a6b3c', 8)
        s.box('wood', (a, 0, .64), (.1, .5, .08), '#9a6b3c')
    s.box('wood', (0, 0, .73), (2.1, .34, .09), '#ddb273'); s.pop()
    for i in range(16): s.box('wood', (x + R.gauss(0, .5), y + R.gauss(0, .4), F + .02), (.12, .05, .015), '#efcf98', r=(R.uniform(-.3, .3), 0, R.uniform(0, 3)), ch=.002)

def build_bio():
    frame([(-W / 2, D / 2, 1.2, D / 2, 1.35), (W / 2, .5, W / 2, D / 2, 2.6)]); scaffold(-3.2, 3.55, 3.1, 3.55, 3.1)
    dna(s, .9, 1.1, F + .2, 2.5, .42, 1.5)
    # 螺旋化石
    s.push(-2.1, 1.3, F); 
    for i in range(46): t = i / 46; a = t * 13; r = .06 + .5 * t; s.ball('stone', (math.cos(a) * r, -.02, .78 + math.sin(a) * r), (.05 + .1 * t, .06 + .07 * t, .05 + .1 * t), '#cfa977', 8, j=.12)
    s.box('wood', (0, .08, .1), (1.3, .5, .2), '#8f5f36'); s.pop()
    sawhorse(-1.7, -1.5, .15); person(s, -1.6, -.75, 0, F, shirt='#4e79a6', pants='#5b5045', hat='helmet', arms=((1.0, .4), (.8, .5)), bend=.4); logs(1.9, -2.6, 4, 2.6, .08)
    person(s, 2.0, -.7, 1.2, F, shirt='#d08a3a', pants='#3f4a52', hat='helmet', arms=((2.2, .4), (.5, .5))); crate(s, -2.8, -3.1, .7, .6, .55, F, .12); person(s, .2, 2.6, .3, F, coat=True, arms=((.5, 1.4), (.4, .3))); barrel(s, 3, 1.6, .3, .55, F)
def chem():
    window(-2.55, .9); window(2.1); chart(.75, 1.95, .95, .95, '#c8722f'); chart(-2.6, 1.95, 1, .95, '#3f7a8c', True, 1); window(.9, 1.3, True)
    # 冶煉爐：氧化還原
    s.push(-1.7, 2.4, F); s.lathe('stone', (0, 0, 0), [(1, 0), (.98, .5), (.8, 1.2), (.5, 1.9), (.42, 2.9), (.5, 2.95), (.5, 3.1), (.34, 3.1), (.3, 2.9)], '#a65a3c', 28)
    for zz, r in ((.12, 1.0), (.62, .97), (1.25, .8), (2.0, .5)): s.ring('iron', (0, 0, zz), r, .035, '#4a4542', n=32)
    s.box('dirt', (0, -.95, .5), (.66, .2, .6), '#1a1210'); s.box('fire', (0, -1.05, .32), (.46, .06, .1), '#ff3c08', j=0)
    for i in range(9): s.ball('fire', (R.uniform(-.22, .22), -1.05, .42 + R.uniform(0, .2)), (.055, .04, R.uniform(.08, .15)), R.choice(['#ff4a08', '#ff7410', '#ffa21c']), 8)
    FIRES.append(s.pt((0, -1.05, .52))); s.pop()
    person(s, -.55, 1.05, 1.0, F, shirt='#8c5a3a', pants='#3b3d42', apron='#6b4a34', hat='band', arms=((1.1, .4), (.9, .5)), bend=.1); s.tube('iron', (-.75, .85, F + .95), (-1.65, 1.35, F + .6), .018, .018, '#3a3a3e', 6)
    # 酸鹼長桌：一排由紅到紫的試管
    table(s, 1.55, 2.3, 2.9, .85, z=F, col='#8f5f36')
    s.box('wood', (1.2, 2.2, F + .92), (1.75, .2, .05), '#b98a55'); s.box('wood', (1.2, 2.2, F + .8), (1.75, .24, .06), '#b98a55')
    for sd in (-1, 1): s.box('wood', (1.2 + sd * .86, 2.2, F + .88), (.05, .24, .24), '#8a5a32')
    for i, c in enumerate(('#d8402c', '#e8842c', '#f0c22e', '#5cae4a', '#3a8fc8', '#4a5cc0', '#7a4ab0')): flask(s, .5 + i * .235, 2.2, F + .82, c, 'tube', 1.35)
    flask(s, 2.35, 2.3, F + .76, '#e35f8c', 'erl', 1.35); flask(s, 2.75, 2.2, F + .76, '#e8a02c', 'round', 1.1)
    person(s, 1.35, 3.05, 0, F, coat=True, hair='#4a3a30', arms=((1.0, .8), (1.0, .7)), bend=.15)
    # 浮力水槽：彈簧秤吊著銅塊
    s.push(1.75, -1.25, F); table(s, 0, 0, 2.3, .85, .6); s.box('water', (-.35, 0, .87), (1.1, .62, .5), '#4d9fb5', j=0); s.box('glass', (-.35, 0, .92), (1.16, .68, .64), '#dff3f5', j=0)
    s.tube('metal', (.5, 0, .6), (.5, 0, 1.95), .03, .03, '#c9b16a'); s.tube('metal', (.5, 0, 1.92), (-.35, 0, 1.92), .025, .025, '#c9b16a'); s.box('ceramic', (-.35, 0, 1.68), (.13, .1, .34), '#f4eee0', j=0); s.box('metal', (-.35, -.055, 1.62), (.08, .01, .03), '#d2503a', j=0)
    s.tube('metal', (-.35, 0, 1.5), (-.35, 0, 1.08), .01, .01, '#d8d2c0', 6); s.box('metal', (-.35, 0, .96), (.24, .24, .24), '#d07a3a')
    flask(s, .85, 0, .64, '#34b3c9', 'beaker', 1.4); s.pop()
    person(s, 1.35, -.35, 0, F, shirt='#f3f0e6', pants='#2f3d5c', arms=((1.2, .6), (.8, .8)), bend=.15); person(s, 2.75, -2.35, 2.6, F, skirt=True, pants='#2c4a6e', arms=((1.1, .5), (.5, .6)))
    # 做肥皂和酯的小桌
    s.push(-2.5, -.55, F, math.pi / 2); table(s, 0, 0, 2.2, .8)
    s.lathe('iron', (-.55, 0, .76), [(.12, 0), (.27, .1), (.32, .24), (.27, .22), (.001, .2)], '#4a4542', 20); s.ball('cloth', (-.55, 0, .96), (.24, .24, .05), '#f3e2b8', 14)
    for i in range(3): s.box('cloth', (.05 + i * .24, -.1 + (i % 2) * .16, .8), (.2, .15, .09), ('#f0d9a0', '#d9e4b8', '#f2c9c0')[i], ch=.02)
    flask(s, .85, .08, .76, '#e8b52c', 'erl', 1.2); s.pop()
    person(s, -1.6, -.75, 1.45, F, coat=True, arms=((1.2, .5), (.9, .8)), bend=.12); person(s, .2, -2.2, 2.4, F, shirt='#f3f0e6', bag='#d2643c', arms=((.3, 1.6), (.2, .3)))
    barrel(s, -2.8, -3.1, .34, .62, F, '#4d9fb5'); crate(s, -1.95, -3.25, .6, .6, .5, F, .15)
    for i in range(7): s.ball('dirt', (-1.95 + R.uniform(-.2, .2), -3.25 + R.uniform(-.2, .2), F + .54), (.11, .1, .09), '#2a2624', 8)
def build_elec():
    frame([(-1.2, D / 2, W / 2, D / 2, 1.35), (W / 2, -2.8, W / 2, .4, 2.6), (-W / 2, 0, -W / 2, D / 2, 1.4)]); scaffold(-3.2, 3.55, 3.1, 3.55, 3.2)
    # 風車
    s.push(-1.5, 1.5, F); s.lathe('stone', (0, 0, 0), [(.75, 0), (.7, .12), (.001, .121)], '#a7a093', 24)
    for a in range(4): w = a * 1.571 + .785; s.tube('wood', (math.cos(w) * .55, math.sin(w) * .55, .1), (math.cos(w) * .16, math.sin(w) * .16, 2.8), .06, .05, '#8f5f36', 9)
    for z, r in ((.9, .43), (1.8, .29)): 
        for a in range(4): w = a * 1.571 + .785; v = w + 1.571; s.tube('wood', (math.cos(w) * r, math.sin(w) * r, z), (math.cos(v) * r, math.sin(v) * r, z), .035, .035, '#8f5f36', 8)
    s.tube('iron', (0, .3, 2.85), (0, -.5, 2.85), .11, .09, '#4a4f58', 14)
    for i in range(6):
        w = i * 1.047 + .2; c, d = math.cos(w), math.sin(w); s.tube('wood', (0, -.5, 2.85), (c * 1.25, -.5, 2.85 + d * 1.25), .03, .025, '#5b3a24', 8)
        q = [(c * .35, -.52, 2.85 + d * .35), (c * 1.22, -.52, 2.85 + d * 1.22), (c * 1.22 - d * .36, -.46, 2.85 + d * 1.22 + c * .36), (c * .35 - d * .2, -.48, 2.85 + d * .35 + c * .2)]; s.quad('cloth', q, '#f1e4c4' if i % 2 else '#d8604a')
    s.pop()
    # 電磁鐵線圈
    s.push(1.9, 1.4, F); table(s, 0, 0, 2.1, .9); s.tube('iron', (-.75, 0, 1.02), (.75, 0, 1.02), .11, .11, '#565c66', 16)
    for i in range(17): s.ring('metal', (-.55 + i * .069, 0, 1.02), .19, .034, '#d07a3a', (0, 1.571, 0), 18, 6)
    for sd in (-1, 1): s.box('wood', (sd * .75, 0, .87), (.12, .34, .24), '#5b3a24')
    s.pop(); person(s, 1.9, 2.45, 0, F, coat=True, arms=((1, .6), (1, .7)), bend=.15)
    logs(-1.9, -2.4, 4, 2.5, -.06); sawhorse(1.6, -1.6, -.1); person(s, 1.5, -.85, .1, F, shirt='#b85c44', pants='#4a4038', hat='helmet', arms=((1, .4), (.8, .5)), bend=.4); person(s, -.6, -.6, .9, F, shirt='#5b7fa8', pants='#3f4a52', hat='helmet', arms=((2.3, .3), (.4, .4))); crate(s, 2.9, -3.1, .65, .6, .5, F, .2); barrel(s, 3, 0, .3, .55, F)

INNER = {'g7-1': bio, 'g7-2': build_bio, 'g8-1': physics, 'g8-2': chem, 'g9-1': sky_, 'g9-2': build_elec}

def roof(w, d, h, rise, col='#565e68', ov=.55):
    """雙坡筒瓦屋頂，屋脊沿 x"""
    hd = d / 2 + ov; hw = w / 2 + ov; Ls = math.hypot(hd, rise); a = math.atan2(rise, hd)
    for sd in (-1, 1):
        s.box('tile', (0, sd * hd / 2, h + rise / 2), (hw * 2, Ls, .1), '#3c434b', r=(-sd * a, 0, 0))
        n = round(hw * 2 / .3)
        for i in range(n + 1):
            x = -hw + i * hw * 2 / n; m = 5; c = jit(lin(col), .1)
            for k in range(m):
                t0, t1 = k / m, (k + 1) / m; s.tube('tile', (x, sd * hd * (1 - t0), h + rise * t0 + .07), (x, sd * hd * (1 - t1), h + rise * t1 + .055), .1, .085, c, 7, cap=k == 0, j=.1)
    for k in range(3): s.box('tile', (0, 0, h + rise + .1 + k * .1), (hw * 2 + .1, .34 - k * .07, .1), shade(lin(col), .85 + k * .12), ch=.02)
    for sd in (-1, 1): s.box('tile', (sd * (hw + .05), 0, h + rise + .28), (.2, .3, .42), '#747d88', ch=.05)

def cottage(w, d, kind):
    h = R.uniform(2.1, 2.5); post = '#6b4529'
    s.box('plaster', (0, 0, h / 2), (w, d, h), R.choice(['#e8dcc0', '#d9c8a6', '#c9b38c']), ch=.02)
    for ax in (0, 1):
        L = (w, d)[ax]; q = (d, w)[ax]; n = max(2, round(L / .28))
        for i in range(n):
            t = L * ((i + .5) / n - .5); p = (t, -q / 2 - .03, h * .3) if ax == 0 else (-q / 2 - .03, t, h * .3); s.box('wood', p, (L / n * .94, .05, h * .6) if ax == 0 else (.05, L / n * .94, h * .6), R.choice(['#9a6c3e', '#8a5c34', '#ab7b48']), j=.12)
        for i in range(round(L / 1.6) + 1):
            t = L * (i / round(L / 1.6) - .5); p = (t, -q / 2 - .05, h / 2) if ax == 0 else (-q / 2 - .05, t, h / 2); s.box('wood', p, (.15, .12, h) if ax == 0 else (.12, .15, h), post)
    s.box('paper', (w * .22, -d / 2 - .08, h * .55), (.9, .03, .6), '#ffc873', j=0)
    for i in range(6): s.box('wood', (w * .22 - .4 + i * .16, -d / 2 - .1, h * .55), (.035, .04, .64), '#4a2e1c')
    s.box('wood', (-w * .2, -d / 2 - .08, .9), (1, .06, 1.8), '#5e3c24')
    roof(w, d, h, R.uniform(1.25, 1.6))

def fence(x0, y0, x1, y1, h=1.1):
    L = math.hypot(x1 - x0, y1 - y0); s.push(x0, y0, 0, math.atan2(y1 - y0, x1 - x0)); n = round(L / .13)
    for i in range(n + 1): s.tube('wood', (L * i / n, 0, 0), (L * i / n, 0, h + R.uniform(-.04, .06)), .05, .045, '#b59a58', 7, j=.16)
    for z in (.3, h * .8): s.tube('wood', (-.05, -.06, z), (L + .05, -.06, z), .035, .035, '#7d6636', 7)
    s.pop()
def stall(x, y, rz, col):
    s.push(x, y, 0, rz); table(s, 0, 0, 2, .8)
    for a in (-1, 1):
        for b in (-1, 1): s.tube('wood', (a * 1.1, b * .55, 0), (a * 1.1, b * .55, 2.0 - b * -.15), .045, .04, '#8f5f36', 8)
    for i in range(8): s.box('cloth', (-1.12 + i * .32, 0, 2.08), (.32, 1.7, .03), col if i % 2 else '#f3ead2', r=(.2, 0, 0), ch=.004, j=.04)
    for i in range(5):
        cc = R.choice(['#e0672f', '#e8b52c', '#7fae3f', '#c8452e']); s.box('wood', (-.78 + i * .39, 0, .8), (.35, .6, .1), '#93602f')
        for k in range(7): s.ball('ceramic', (-.78 + i * .39 + R.uniform(-.11, .11), R.uniform(-.22, .22), .9), .07, cc, 8, j=.12)
    s.pop()
def well(x, y):
    s.push(x, y); s.lathe('stone', (0, 0, 0), [(.75, 0), (.72, .7), (.8, .72), (.8, .86), (.55, .86), (.52, .3)], '#a39c90', 16); s.lathe('water', (0, 0, .6), [(.54, 0), (.001, .001)], '#3f7f8f', 16)
    for a in (-1, 1): s.box('wood', (a * .8, 0, 1.1), (.13, .13, 2.2), '#6b4529')
    s.tube('wood', (-.9, 0, 1.95), (.9, 0, 1.95), .06, .06, '#8f5f36', 9); roof(1.5, .9, 2.15, .5, ov=.2); s.tube('cloth', (0, 0, 1.9), (0, 0, 1.1), .02, .02, '#cdbb8a', 6); barrel(s, 0, 0, .16, .26, .95); s.pop()
def filler(r, c, rows, cols):
    f = r >= rows; k = (r * 3 + c * 5) % 4
    if f: cottage(R.uniform(7, 8.4), R.uniform(5, 6), 0); return
    if k == 1:
        s.push(-.6, .6, 0, math.pi / 2); cottage(R.uniform(6.4, 7.4), R.uniform(4.2, 4.8), 0); s.pop(); s.push(3.3, 2.0); cottage(2.6, 3.4, 0); s.pop(); fence(2, -2.2, 4.4, -2.2); plant(s, 'bush', 3.2, -1.2, 1.2)
    elif k == 2:
        cottage(R.uniform(6.4, 7.4), R.uniform(4.6, 5.2), 0); s.push(-1.8, 5.0); cottage(3, 2.4, 0); s.pop(); fence(-4.2, -3.4, -1.6, -3.4); plant(s, 'azalea', -3.4, -2.9, 1); plant(s, 'azalea', -2.3, -2.9, .9)
    elif k == 3:
        s.push(1.6, 1); cottage(4.6, 5.2, 0); s.pop(); s.push(-2.9, 2.2, 0, math.pi / 2); cottage(3.6, 2.8, 0); s.pop(); crate(s, -2.4, -1.2, .9, .8, .7); crate(s, -3.3, -1.1, .7, .7, .55); barrel(s, -1.6, -1.3); fence(-4.4, -2.4, -1.2, -2.4)
    else: cottage(R.uniform(6.6, 7.6), R.uniform(4.8, 5.6), 0)

def town(cols, rows):
    CS, RS = (9.7, -2.8), (-6.3, -13.3)
    org = lambda c, r: (c * CS[0] + r * RS[0], c * CS[1] + r * RS[1])
    hs = []
    for i, (bid, col, st) in enumerate(BOOKS):
        c, r = i % cols, i // cols; x, y = org(c, r); s.push(x, y); nl, nf = len(LAMPS), len(FIRES); shell(st, col)
        gate(st, col); INNER[bid]()
        q = lambda a, b, z=0: [round(v, 4) for v in proj(s.pt((a, b, z)))]
        X, Y = W / 2 + .3, D / 2 + .3
        hs.append(dict(bookId=bid, col=c, row=r, stand=q(0, -Y - 1.55), poly=[q(-X, -Y), q(X, -Y), q(X, Y), q(X, Y, HB), q(-X, Y, HB), q(-X, Y), ], sign=q(0, D / 2, HB), front=q(0, -Y, 0), lane=q(5.15, -Y - 1.55), laneTop=q(5.15, 4.4), left=q(-4.75, -Y - 1.55), leftTop=q(-4.75, 4.6), lamps=LAMPS[nl:], fires=FIRES[nf:]))
        # 門邊植栽
        for px, k, kk in ((-3.1, 'fern', .95), (-2.5, 'fern', .8), (3.1, 'fern', .95), (2.55, 'fern', .75), (-3.75, 'fern', .85)): plant(s, k, px, -D / 2 - .62, kk)
        plant(s, R.choice(['bush', 'azalea']), 3.75, -D / 2 - .5, .85); plant(s, 'bush', -4.1, 1.8, .8); plant(s, 'fern', -4.1, 2.8, .9); plant(s, 'fern', -4.05, -1.6, .8)
        for k in range(3): s.ball('stone', (R.uniform(-3.8, 3.8), -D / 2 - R.uniform(.45, .8), .06), (R.uniform(.12, .22), .14, .12), '#9b9488', 8)
        s.pop()
    # 屋間後方的樹與背景民宅
    for r in range(-2, rows + 2):
        for c in range(-4, cols + 5):
            if 0 <= c < cols and 0 <= r < rows: continue
            x, y = org(c, r); s.push(x + R.uniform(-.4, .4), y + (-2.0 if r >= rows else 0) + R.uniform(-.3, .3)); filler(r, c, rows, cols)
            if r < rows:
                barrel(s, 2.6, -3.3); barrel(s, 3.3, -3.2, .28, .52); crate(s, -2.6, -3.3, .7, .6, .55, 0, .1); plant(s, 'fern', -3.4, -3.2); plant(s, 'fern', 1.6, -3.2, .8)
            plant(s, R.choice(['maple', 'green', 'bamboo', 'pine', 'cherry']), -4.4, 3.2, 1.0 if r < rows else .8); plant(s, 'bamboo', 4.4, 3.4, 1); s.pop()
    for r in range(rows):
        for c in range(cols):
            x, y = org(c, r); k = ('cherry', 'maple', 'green', 'maple', 'cherry', 'bamboo')[(c + r * cols) % 6]
            s.push(x, y); plant(s, k, -2.7, 5.5, .66); plant(s, 'bamboo', -3.6, 4.9, .7); [plant(s, R.choice(['fern', 'fern', 'bush', 'azalea']), -1.6 + i * .78 + R.uniform(-.15, .15), 4.85 + R.uniform(0, .3), R.uniform(.6, .9)) for i in range(7)]; [plant(s, 'fern', -4.0, v, R.uniform(.5, .8)) for v in (-3.2, -.4, .7, 3.6)]; s.pop()
    # 街邊的攤子、水井（放在房子前方街道的下緣，不擋門口）
    for (c, r, dx, dy, k) in ((-1, 0, 1, -7.2, 0), (cols, 0, -1.5, -7.5, 1), (cols, 1, 0, -6.8, 2), (-1, 1, 2, -7, 3), (0, -1, 0, -6, 0), (1, -1, 1.5, -6, 2), (2, -1, 0, -6.2, 1)):
        x, y = org(c, r); (stall(x + dx, y + dy, .05, ('#c94f3a', '#3f7fae', '#5a9a5a')[k % 3]) if k != 3 else well(x + dx, y + dy))
    return hs, org

def ground(cx, cy, w, h):
    """石板路：一排一排寬度不一的石板，縫隙長青苔。只鋪鏡頭看得到的範圍"""
    s.quad('dirt', [(-90, -90, -.03), (90, -90, -.03), (90, 90, -.03), (-90, 90, -.03)], '#59603a', j=0)
    # 投影座標反推地面範圍
    se = math.sin(EL); ys = -60.0
    while ys < 60:
        d = R.uniform(.42, .6); xs = -60 + R.uniform(0, 1)
        while xs < 60:
            ww = R.uniform(.45, .95); px, py = proj((xs + ww / 2, ys + d / 2, 0))
            if abs(px - cx) < w / 2 + 1 and abs(py - cy) < h / 2 + 1:
                c = R.choice(['#b0a593', '#9f9583', '#bfb39c', '#948b7c', '#b5a27f', '#a3a08a']); s.box('pave', (xs + ww / 2, ys + d / 2, R.uniform(-.02, .012)), (ww - .065, d - .065, .1), c, r=(R.uniform(-.01, .01), R.uniform(-.01, .01), R.uniform(-.012, .012)), ch=.035, j=.1, edge=1.18)
            xs += ww
        ys += d

def folk(org, cols, rows):
    """街上走動以外的靜態人物"""
    P = [(0, 0, -3.3, -6.0, 1.0), (0, 0, 3.1, -6.0, -2.2), (1, 0, 3.2, -6.0, 2.0), (2, 0, 3.2, -6.3, .2), (0, 1, -3.3, -6.0, 1.5), (1, 1, 3, -6.0, -1.0), (2, 1, -3, -6.9, 2.3), (1, 2, 2.6, -7.2, -1), (0, 2, -2.6, -7, 1.1)]
    O = [dict(shirt='#5b7a8c', apron='#d9ccb0'), dict(skirt=True, pants='#2c4a6e'), dict(bag='#3f77a8'), dict(coat=True), dict(shirt='#7c5a8a', hat='straw'), dict(bag='#d2643c'), dict(skirt=True, pants='#2c4a6e', bag='#e0b040'), dict(shirt='#6b8a58', hat='straw'), dict(coat=True)]
    for (c, r, dx, dy, a), o in zip(P, O):
        if c < cols and r < rows: x, y = org(c, r); person(s, x + dx, y + dy, a, arms=((.5, 1.2), (.3, .4)), **o)

if __name__ == '__main__':
    mode, px, spp, out = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
    reset(); init_plants(); cols, rows = (3, 2) if mode == 'land' else (2, 3)
    hs, org = town(cols, rows); folk(org, cols, rows)
    allp = [p for h in hs for p in h['poly'] + [h['stand']]]; x0, x1 = min(p[0] for p in allp), max(p[0] for p in allp); y0, y1 = min(p[1] for p in allp), max(p[1] for p in allp)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; w, h = (58, 34) if mode == 'land' else (31, 45)
    ground(cx, cy, w, h); s.objects('town'); camera(cx, cy, w, h, px); light(); cycles(spp)
    T = lambda p: [round(p[0] - cx + w / 2, 3), round(p[1] - cy + h / 2, 3)]
    for q in hs:
        for k in ('stand', 'sign', 'front', 'lane', 'laneTop', 'left', 'leftTop'): q[k] = T(q[k])
        q['poly'] = [T(p) for p in q['poly']]; q['lamps'] = [T(proj(p)) for p in q['lamps']]; q['fires'] = [T(proj(p)) for p in q['fires']]; del q['front']
    json.dump(dict(w=w, h=h, safe=[*T((x0, y0)), *T((x1, y1))], houses=hs), open(out + '.json', 'w'))
    if spp: render(out + '.png')
