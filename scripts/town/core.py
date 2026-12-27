"""core.py｜小工具：把零件（方塊、圓柱、球、葉片）依材質合併成 mesh，並建立 Cycles 材質"""
import bpy, math, random
from mathutils import Vector, Matrix, Euler

R = random.Random(7)

def lin(c):
    if isinstance(c, str):
        c = c.lstrip('#'); c = [int(c[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def shade(c, k): return tuple(min(1, max(0, x * k)) for x in c)
def jit(c, a=.08):
    k = 1 + R.uniform(-a, a); t = R.uniform(-a, a) * .25
    return (min(1, c[0] * k * (1 + t)), min(1, c[1] * k), min(1, c[2] * k * (1 - t)))

class Buf:
    def __init__(s): s.v = []; s.f = []; s.c = []; s.g = []; s.sm = []
    def add(s, verts, faces, cols, grain, smooth=False):
        o = len(s.v); s.v += verts; s.g += grain
        for i, f in enumerate(faces):
            s.f.append([o + k for k in f]); s.c.append(cols[i] if isinstance(cols, list) else cols); s.sm.append(smooth)

class Scene:
    """一組 {材質: Buf}；M 是目前的座標變換"""
    def __init__(s): s.b = {}; s.M = Matrix(); s.st = []
    def push(s, x=0, y=0, z=0, rz=0, k=1):
        s.st.append(s.M.copy()); s.M = s.M @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(k, 4)
    def pop(s): s.M = s.st.pop()
    def buf(s, m): return s.b.setdefault(m, Buf())
    def pt(s, p): return tuple(s.M @ Vector(p))

    def box(s, m, c, size, col, r=(0, 0, 0), ch=None, j=.07, edge=1.35):
        """倒角方塊；c 中心、size 寬深高；倒角面較亮，像磨過的邊"""
        col = jit(lin(col) if isinstance(col, str) else col, j)
        h = [x / 2 for x in size]
        e = min(.03 if ch is None else ch, min(h) * .45)
        T = s.M @ Matrix.Translation(c) @ Euler(r).to_matrix().to_4x4()
        ax = sorted(range(3), key=lambda k: -size[k])
        off = (R.uniform(0, 90), R.uniform(0, 90), R.uniform(0, 90))
        V = []; G = []; idx = {}
        for a in range(3):
            for sx in (-1, 1):
                for sy in (-1, 1):
                    for sz in (-1, 1):
                        q = [sx * h[0], sy * h[1], sz * h[2]]
                        for k in range(3):
                            if k != a: q[k] -= math.copysign(e, q[k])
                        idx[(a, sx, sy, sz)] = len(V); V.append(tuple(T @ Vector(q)))
                        G.append((q[ax[0]] + off[0], q[ax[1]] + off[1], q[ax[2]] + off[2]))
        F = []; C = []; ec = shade(col, edge)
        I = lambda a, t: idx[(a,) + tuple(t)]
        for a in range(3):
            b, d = (a + 1) % 3, (a + 2) % 3
            for sg in (-1, 1):
                q = []
                for (u, w) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    t = [0, 0, 0]; t[a] = sg; t[b] = u; t[d] = w; q.append(I(a, t))
                F.append(q if sg > 0 else q[::-1]); C.append(col)
        for a in range(3):  # 稜邊沿 a 軸
            b, d = (a + 1) % 3, (a + 2) % 3
            for u in (-1, 1):
                for w in (-1, 1):
                    def t(sa):
                        x = [0, 0, 0]; x[a] = sa; x[b] = u; x[d] = w; return x
                    q = [I(b, t(-1)), I(b, t(1)), I(d, t(1)), I(d, t(-1))]
                    F.append(q if u * w < 0 else q[::-1]); C.append(ec)
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    q = [I(k, (sx, sy, sz)) for k in range(3)]
                    F.append(q if sx * sy * sz > 0 else q[::-1]); C.append(ec)
        s.buf(m).add(V, F, C, G)

    def tube(s, m, a, b, r0, r1, col, n=12, cap=True, j=.05, smooth=True, sx=1, sy=1):
        """a 到 b 的圓柱／錐；sx, sy 可壓扁"""
        col = jit(lin(col) if isinstance(col, str) else col, j)
        a = Vector(a); b = Vector(b); d = b - a; L = d.length or 1e-6
        q = d.to_track_quat('Z', 'Y').to_matrix() if abs(d.normalized().z) < .9999 else (Matrix.Identity(3) if d.z > 0 else Matrix.Rotation(math.pi, 3, 'X'))
        V = []; G = []; o = R.uniform(0, 90)
        for t, r in ((0, r0), (1, r1)):
            for i in range(n):
                w = 2 * math.pi * i / n
                V.append(tuple(s.M @ (a + q @ Vector((math.cos(w) * r * sx, math.sin(w) * r * sy, t * L)))))
                G.append((t * L + o, w * max(r, .05) + o, o))
        F = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
        s.buf(m).add(V, F, col, G, smooth)
        if cap: s.buf(m).add(V, [list(range(n))[::-1], [n + i for i in range(n)]], col, G)

    def lathe(s, m, c, prof, col, n=20, sx=1, sy=1, j=.05, rz=0):
        """prof: [(r, z)...] 由下往上"""
        col = jit(lin(col) if isinstance(col, str) else col, j); V = []; G = []; o = R.uniform(0, 90)
        for r, z in prof:
            for i in range(n):
                w = 2 * math.pi * i / n + rz
                V.append(tuple(s.M @ Vector((c[0] + math.cos(w) * r * sx, c[1] + math.sin(w) * r * sy, c[2] + z))))
                G.append((z + o, w * r + o, o))
        F = [[k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i] for k in range(len(prof) - 1) for i in range(n)]
        s.buf(m).add(V, F, col, G, True)

    def ball(s, m, c, r, col, n=16, j=.03, rot=None, z0=-1):
        """橢球；r 可為三軸；z0 只留上方一部分（帽子、頭髮）"""
        if not hasattr(r, '__len__'): r = (r, r, r)
        col = jit(lin(col) if isinstance(col, str) else col, j)
        T = s.M @ Matrix.Translation(c) @ (Euler(rot).to_matrix().to_4x4() if rot else Matrix())
        k = max(4, n // 2); V = []; G = []; o = R.uniform(0, 90); lo = math.asin(z0)
        for a in range(k + 1):
            t = lo + (math.pi / 2 - lo) * a / k
            for i in range(n):
                w = 2 * math.pi * i / n
                p = Vector((math.cos(t) * math.cos(w) * r[0], math.cos(t) * math.sin(w) * r[1], math.sin(t) * r[2]))
                V.append(tuple(T @ p)); G.append((p.x + o, p.y + o, p.z + o))
        F = [[a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i] for a in range(k) for i in range(n)]
        s.buf(m).add(V, F, col, G, True)

    def ring(s, m, c, rad, r, col, rot=(0, 0, 0), n=40, k=8, arc=1.0, start=0):
        T = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
        pts = [T @ Vector((math.cos(start + 2 * math.pi * arc * i / n) * rad, math.sin(start + 2 * math.pi * arc * i / n) * rad, 0)) for i in range(n + 1)]
        for a, b in zip(pts, pts[1:]): s.tube(m, a, b, r, r, col, k, cap=False, j=0)

    def quad(s, m, pts, col, j=.08):
        col = jit(lin(col) if isinstance(col, str) else col, j); o = R.uniform(0, 90)
        s.buf(m).add([tuple(s.M @ Vector(p)) for p in pts], [list(range(len(pts)))], col, [(p[0] + o, p[1] + o, p[2] + o) for p in pts])

    def objects(s, name, coll=None):
        out = []
        for m, b in s.b.items():
            me = bpy.data.meshes.new(name + '_' + m)
            me.from_pydata(b.v, [], b.f); 
            ca = me.attributes.new('Col', 'FLOAT_COLOR', 'FACE')
            ca.data.foreach_set('color', [x for c in b.c for x in (c[0], c[1], c[2], 1)])
            g = me.attributes.new('Grain', 'FLOAT_VECTOR', 'POINT'); g.data.foreach_set('vector', [x for p in b.g for x in p])
            me.polygons.foreach_set('use_smooth', b.sm)
            me.materials.append(MATS[m]); me.update()
            ob = bpy.data.objects.new(me.name, me); (coll or bpy.context.scene.collection).objects.link(ob); out.append(ob)
        return out

MATS = {}
def mat(name, rough=.7, grain=None, amp=.25, bump=.0, metal=0, trans=0, emit=0, alpha=1, spec=.4, transl=0, dirt=0, sheen=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    P = N['Principled BSDF']; A = N.new('ShaderNodeAttribute'); A.attribute_name = 'Col'; col = A.outputs['Color']
    def math_(op, a, b=None):
        q = N.new('ShaderNodeMath'); q.operation = op
        L.new(a, q.inputs[0]) if not isinstance(a, (int, float)) else setattr(q.inputs[0], 'default_value', a)
        if b is not None: L.new(b, q.inputs[1]) if not isinstance(b, (int, float)) else setattr(q.inputs[1], 'default_value', b)
        return q.outputs[0]
    def mul(c, f):
        q = N.new('ShaderNodeVectorMath'); q.operation = 'SCALE'; L.new(c, q.inputs[0]); L.new(f, q.inputs['Scale']); return q.outputs[0]
    if grain:
        G = N.new('ShaderNodeAttribute'); G.attribute_name = 'Grain'
        S = N.new('ShaderNodeVectorMath'); S.operation = 'MULTIPLY'; L.new(G.outputs['Vector'], S.inputs[0]); S.inputs[1].default_value = grain
        T = N.new('ShaderNodeTexNoise'); T.inputs['Scale'].default_value = 1; T.inputs['Detail'].default_value = 6; T.inputs['Roughness'].default_value = .65
        L.new(S.outputs[0], T.inputs['Vector'])
        f = math_('ADD', math_('MULTIPLY', math_('SUBTRACT', T.outputs['Fac'], .5), amp * 4), 1)
        col = mul(col, f)
        if bump:
            B = N.new('ShaderNodeBump'); B.inputs['Strength'].default_value = bump; B.inputs['Distance'].default_value = .02
            L.new(T.outputs['Fac'], B.inputs['Height']); L.new(B.outputs[0], P.inputs['Normal'])
    if dirt:  # 大面積的水漬、苔痕
        g2 = N.new('ShaderNodeNewGeometry'); T2 = N.new('ShaderNodeTexNoise'); T2.inputs['Scale'].default_value = .9; T2.inputs['Detail'].default_value = 5
        L.new(g2.outputs['Position'], T2.inputs['Vector'])
        col = mul(col, math_('ADD', math_('MULTIPLY', math_('SUBTRACT', T2.outputs['Fac'], .5), dirt * 4), 1))
    L.new(col, P.inputs['Base Color']); P.inputs['Roughness'].default_value = rough; P.inputs['Metallic'].default_value = metal
    P.inputs['Specular IOR Level'].default_value = spec; P.inputs['Transmission Weight'].default_value = trans; P.inputs['Alpha'].default_value = alpha
    if emit: L.new(col, P.inputs['Emission Color']); P.inputs['Emission Strength'].default_value = emit
    if transl:
        T3 = N.new('ShaderNodeBsdfTranslucent'); L.new(col, T3.inputs['Color']); X = N.new('ShaderNodeMixShader'); X.inputs[0].default_value = transl
        O = N['Material Output']; L.new(P.outputs[0], X.inputs[1]); L.new(T3.outputs[0], X.inputs[2]); L.new(X.outputs[0], O.inputs['Surface'])
    MATS[name] = m; return m

def init_mats():
    mat('wood', .62, (1.2, 22, 22), .3, .35, spec=.3)
    mat('stone', .85, (5, 5, 5), .28, .6, spec=.25, dirt=.1)
    mat('pave', .8, (4, 4, 4), .24, .6, spec=.3, dirt=.13)
    mat('plaster', .9, (3, 3, 3), .07, .15, spec=.2, dirt=.07)
    mat('tile', .5, (6, 6, 6), .22, .3, spec=.45, dirt=.14)
    mat('cloth', .95, (30, 30, 30), .1, spec=.1)
    mat('skin', .55, spec=.3)
    mat('metal', .32, (9, 9, 9), .12, metal=1)
    mat('iron', .5, (9, 9, 9), .2, .2, metal=.7)
    mat('ceramic', .22, spec=.5)
    mat('glass', .08, alpha=.2, spec=.9)
    mat('liquid', .15, spec=.5, emit=.12)
    mat('water', .06, (2.5, 2.5, 2.5), .15, .35, spec=.8)
    mat('leaf', .55, spec=.3, transl=.35)
    mat('paper', .8, emit=1.9)
    mat('fire', .8, emit=1.7)
    mat('dirt', 1, (3, 3, 3), .3, .7, spec=.05, dirt=.2)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); init_mats()
    if not bpy.context.scene.world: bpy.context.scene.world = bpy.data.worlds.new('w')

AZ = math.radians(25); EL = math.radians(42)
RIGHT = Vector((math.cos(AZ), -math.sin(AZ), 0))
UP = Vector((math.sin(AZ) * math.sin(EL), math.cos(AZ) * math.sin(EL), math.cos(EL)))
def proj(p): p = Vector(p); return (p.dot(RIGHT), -p.dot(UP))

def camera(cx, cy, w, h, px):
    """正交相機：畫面中心在投影座標 (cx, cy)，涵蓋 w×h 公尺，每公尺 px 像素"""
    s = bpy.context.scene; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; o = bpy.data.objects.new('c', cam); s.collection.objects.link(o)
    back = RIGHT.cross(UP); o.matrix_world = Matrix((RIGHT, UP, back)).transposed().to_4x4()
    o.location = RIGHT * cx - UP * cy + back * 90; cam.clip_end = 300; cam.ortho_scale = max(w, h); s.camera = o
    s.render.resolution_x = round(w * px); s.render.resolution_y = round(h * px); s.render.resolution_percentage = 100

def light(sun=5.4, sky=.95):
    s = bpy.context.scene; w = s.world; w.use_nodes = True; b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    b.inputs[0].default_value = (.62, .76, 1, 1); b.inputs[1].default_value = sky
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun; l.color = (1, .84, .6); l.angle = math.radians(3); o = bpy.data.objects.new('sun', l); s.collection.objects.link(o)
    o.rotation_euler = Vector((-.62, .28, 1)).to_track_quat('Z', 'Y').to_euler()  # 光從左上後方來

def cycles(spp=64, look='AgX - Punchy', exposure=.55):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = 3; c.transparent_max_bounces = 6
    c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = look; s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'PNG'

def render(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
