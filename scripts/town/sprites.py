"""sprites.py｜街上走動的人：每人 8 個方向 × (1 站姿 + 8 步) 的走路圖"""
import sys, math
from core import *
from props import person
PX, CW, CH = 64, 2.1, 2.5   # 每格 2.1×2.5 公尺，腳底在格底往上 0.45 公尺
who = {'student': dict(bag='#e0672f'), 'girl': dict(skirt=True, pants='#2c4a6e', bag='#3f77a8'), 'keeper': dict(shirt='#7c5a8a', hat='straw')}
reset(); light(); cols, rows = 9, 8; s = Scene(); F = Vector((math.sin(AZ), math.cos(AZ), 0)); n = 0
for name, o in who.items():
    for d in range(8):
        for f in range(9):
            sx = (f + .5) * CW + n * cols * CW; sy = (d + 1) * CH - .45; p = RIGHT * sx + F * (-sy / math.sin(EL))
            person(s, p.x, p.y, d * math.pi / 4 + math.pi / 2, walk=None if f == 0 else (f - 1) * math.pi / 4, arms=((.12, .25), (.12, .25)), **o)
    n += 1
s.objects('p'); w, h = CW * cols * 3, CH * rows; camera(w / 2, h / 2, w, h, PX); cycles(40)
o = bpy.context.scene.camera; o.location += RIGHT.cross(UP) * 60
bpy.context.scene.render.film_transparent = True; bpy.context.scene.render.image_settings.color_mode = 'RGBA'; render(sys.argv[1])
