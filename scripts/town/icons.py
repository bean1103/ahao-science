"""icons.py｜六張門牌上的小器材圖示（一格 1×1）"""
import sys
from core import *
import props
from props import *
reset(); light(); s = Scene(); F = Vector((math.sin(AZ), math.cos(AZ), 0)); C = 3.0
def at(i, k, dz=0): p = RIGHT * ((i + .5) * C) + F * (-(C * .86) / math.sin(EL)); s.push(p.x, p.y, dz, 0, k)
at(0, 3.6); microscope(s, 0, 0, 0, .7); s.pop()
at(1, .95, .1); dna(s, 0, 0, .16, 2.5, .5, 1.1); s.pop()
at(2, 2.5); balance(s, 0, 0, 0, 1.1); s.pop()
at(3, 4.2); flask(s, -.12, 0, 0, '#2f8fd0', 'round', 1.3); flask(s, .2, -.08, 0, '#e8842c', 'erl', 1.15); s.pop()
at(4, 1.05); armillary(s, 0, 0, 1.5, .95); s.pop()
at(5, 1.6); s.tube('iron', (-.75, 0, .5), (.75, 0, .5), .17, .17, '#565c66', 20)
for i in range(11): s.ring('metal', (-.5 + i * .1, 0, .5), .3, .055, '#d07a3a', (0, 1.571, 0), 24, 8)
for sd in (-1, 1): s.box('wood', (sd * .75, 0, .25), (.16, .5, .5), '#7b4d2a')
s.pop()
s.objects('i'); camera(C * 3, C / 2, C * 6, C, 44); cycles(64); sc = bpy.context.scene; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; render(sys.argv[1])
