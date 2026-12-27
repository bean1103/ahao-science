"""outfits.py｜學生可以換的衣服。每套 × 短髮／辮子各一張走路圖（格子和 sprites.py 相同，解析度較高），
另外算一張選衣服用的正面照。python outfits.py sheet 衣服id short|pony 輸出檔 ；python outfits.py photos 輸出檔
加一套新衣服：在 OUTFITS 多放一筆，再到 science-house/js/core/outfits.js 加上名稱（順序要一樣）。"""
import sys, math
from core import *
from props import person
PX, CW, CH = 96, 2.1, 2.5


def goggles(s, z):
    s.lathe('cloth', (0, 0, z + .02), [(.178, -.018), (.178, .018)], '#2b2f36', 18)
    for a in (-1, 1): s.ball('ceramic', (a * .062, -.158, z + .01), (.052, .022, .045), '#7fd0e8', 12, j=0)

def stripes(s, z):
    s.lathe('cloth', (0, 0, .2), [(.172, 0), (.178, .07)], '#ffffff', 18, sy=.74)
    s.lathe('cloth', (0, 0, z + .06), [(.18, 0), (.18, .045)], '#ffd23f', 18)

def hood(s, z):
    s.ball('ceramic', (0, .035, z + .03), (.2, .19, .205), '#f7c52b', 18, j=0, z0=-.25, rot=(-.5, 0, 0))
    s.lathe('ceramic', (0, 0, 0), [(.27, -.3), (.215, -.05), (.185, .3), (.16, .44)], '#f7c52b', 18, sy=.8, j=0)
    for h in (-.05, .12, .28): s.ball('ceramic', (0, -.165 + h * .06, h), (.02, .012, .02), '#c4452e', 8)

def safari(s, z):
    s.lathe('cloth', (0, 0, z + .07), [(.29, 0), (.28, .015), (.175, .03), (.165, .15), (.1, .19), (.001, .2)], '#b99a5f', 20)
    s.lathe('cloth', (0, 0, z + .1), [(.178, 0), (.175, .045)], '#5b3a24', 20)
    s.lathe('cloth', (0, 0, .45), [(.15, 0), (.1, .05)], '#d2503a', 16, sy=.8)

def tools(s, z):
    s.lathe('cloth', (0, 0, -.02), [(.165, 0), (.165, .06)], '#6b4328', 16, sy=.8)
    s.tube('wood', (.17, -.05, -.16), (.17, -.05, .04), .016, .016, '#b98448', 8); s.box('iron', (.17, -.05, .05), (.05, .12, .05), '#5a6068')

def space(s, z):
    s.ball('glass', (0, -.01, z + .01), (.235, .235, .235), '#dff3ff', 22, j=0)
    s.lathe('ceramic', (0, 0, z - .2), [(.17, 0), (.185, .03), (.17, .06)], '#e2703a', 20)
    s.box('ceramic', (0, -.135, .24), (.17, .04, .12), '#4a6fa5', ch=.02); s.ball('fire', (-.04, -.16, .25), (.016, .01, .016), '#ff5a2a', 8); s.ball('ceramic', (.04, -.16, .25), (.016, .01, .016), '#6fd08c', 8)

OUTFITS = {
    'uniform': dict(bag='#e0672f'),
    'skirt': dict(skirt=True, pants='#2c4a6e', bag='#3f77a8'),
    'lab': dict(coat=True, pants='#4a5568', extra=goggles),
    'sport': dict(shirt='#d8402f', pants='#263a63', shorts=True, legs='#f3f1ea', shoes='#f2f2f2', extra=stripes),
    'rain': dict(shirt='#f7c52b', pants='#3d6fa0', shoes='#d2402f', sleeves=True, extra=hood),
    'explorer': dict(shirt='#a9a468', pants='#6e5a3a', shoes='#5b3a24', bag='#4c7a45', extra=safari),
    'maker': dict(shirt='#3f78a8', pants='#4a4038', apron='#c98a4a', hat='helmet', extra=tools),
    'space': dict(shirt='#eef0f2', pants='#e6e9ec', shoes='#e2703a', bag='#cfd6dd', sleeves=True, extra=space),
}
if __name__ == '__main__':
    reset(); light(); s = Scene(); F = Vector((math.sin(AZ), math.cos(AZ), 0))
    put = lambda x, y, rz, walk, o: (lambda p: person(s, p.x, p.y, rz, walk=walk, arms=((.12, .25), (.12, .25)), **o))(RIGHT * x + F * (-y / math.sin(EL)))
    if sys.argv[1] == 'sheet':
        o = dict(OUTFITS[sys.argv[2]], pony=sys.argv[3] == 'pony'); cols, rows, out = 9, 8, sys.argv[4]
        for d in range(8):
            for f in range(9): put((f + .5) * CW, (d + 1) * CH - .45, d * math.pi / 4 + math.pi / 2, None if f == 0 else (f - 1) * math.pi / 4, o)
    else:
        cols, rows, out = len(OUTFITS), 2, sys.argv[2]
        for r in range(2):
            for c, o in enumerate(OUTFITS.values()): put((c + .5) * CW, (r + 1) * CH - .4, -.35, None, dict(o, pony=r == 1))
    s.objects('p'); w, h = CW * cols, CH * rows; camera(w / 2, h / 2, w, h, PX); cycles(32); bpy.context.scene.camera.location += RIGHT.cross(UP) * 60
    sc = bpy.context.scene; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; render(out)
