# Draws the DuckyDraft icon drafts: blender -b --factory-startup -P "DuckyDraft.py" -- C:\full\path\out.png 1024 128 A   (last word: version A, B or C)
import bpy, sys
from math import sin, cos, pi, sqrt, radians, exp
from mathutils import Vector
out, size, samples = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
sc = bpy.context.scene

def lin(h):
    return [((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))] + [1]
def mat(name, col, rough=.45, coat=0, sss=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = .5 if coat else .28; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.3, .15, .05)
    return m
def mesh(name, v, f, m, solid=0, sub=2, offset=0, bevel=0):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o); me.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    if solid: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = solid; s.offset = offset
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; b.limit_method = 'ANGLE'; b.angle_limit = radians(50)
    if sub: s = o.modifiers.new('u', 'SUBSURF'); s.levels = s.render_levels = sub
    for p in me.polygons: p.use_smooth = True
    return o
def rings(name, rs, m, wrap=True, cap0=False, cap1=False, **k):
    n = len(rs[0]); v = [p for r in rs for p in r]; f = []
    for i in range(len(rs) - 1):
        for j in range(n if wrap else n - 1):
            a, b = i*n + j, i*n + (j+1) % n; f.append((a, b, b+n, a+n))
    if cap0: v.append(sum((Vector(p) for p in rs[0]), Vector()) / n); f += [(len(v)-1, (j+1) % n, j) for j in range(n)]
    if cap1: v.append(sum((Vector(p) for p in rs[-1]), Vector()) / n); q = (len(rs)-1)*n; f += [(len(v)-1, q+j, q+(j+1) % n) for j in range(n)]
    return mesh(name, v, f, m, **k)
def tube(name, pts, r, m, radii=None):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; c.resolution_u = 16
    s = c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u = True; s.order_u = 4
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    o = bpy.data.objects.new(name, c); sc.collection.objects.link(o); c.materials.append(m); return o
def ball(name, loc, scale, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, location=loc); o = bpy.context.object; o.name = name; o.scale = scale
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

N = 128
def lathe(name, prof, m, axis='z', warp=None, **k):
    R = []
    for r, h in prof:
        row = []
        for j in range(N):
            t = 2*pi*j/N; p = (r*cos(t), r*sin(t), h) if axis == 'z' else (r*cos(t), h, r*sin(t))
            row.append(warp(*p) if warp else p)
        R.append(row)
    return rings(name, R, m, sub=2, **k)
def group(name, objs, loc, rot, scale=1):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = loc; e.rotation_euler = [radians(a) for a in rot]; e.scale = (scale,)*3
    for o in objs: o.parent = e
    return e
import os
import numpy as np
VAR = sys.argv[-1]
def slab(name, pts, y0, y1, m, bevel=.08, seg=6):      # polygon in the picture plane (x, z), thick along y, soft edges
    n = len(pts); v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2*n - 1, n - 1, -1))] + [(i, (i+1) % n, (i+1) % n + n, i + n) for i in range(n)]
    o = mesh(name, v, f, m, sub=0); b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = radians(40); b.harden_normals = True
    return o
def rrect(w, h, r, cx=0, cz=0, k=10):                  # rounded rectangle
    P = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        P += [(cx + sx*(w/2 - r) + r*cos(radians(a0 + 90*i/k)), cz + sz*(h/2 - r) + r*sin(radians(a0 + 90*i/k))) for i in range(k + 1)]
    return P
# Soft distance fields for shapes that melt into each other
class Field:
    def __init__(s, lo=-2.4, hi=2.4, H=float(os.environ.get('GRID', '.03'))):
        s.lo, s.H = lo, H; a = lo + H*np.arange(int((hi - lo)/H)); s.X, s.Y, s.Z = np.meshgrid(a, a, a, indexing='ij'); s.d = None
    def ell(s, c, r, rot=(0, 0, 0)):
        from mathutils import Euler
        M = np.array(Euler([radians(a) for a in rot]).to_matrix()).T; q = [s.X - c[0], s.Y - c[1], s.Z - c[2]]
        x, y, z = [sum(M[i][j]*q[j] for j in range(3)) for i in range(3)]
        k0 = np.sqrt((x/r[0])**2 + (y/r[1])**2 + (z/r[2])**2); k1 = np.sqrt((x/r[0]**2)**2 + (y/r[1]**2)**2 + (z/r[2]**2)**2)
        return k0*(k0 - 1)/np.maximum(k1, 1e-6)
    def add(s, e, k=.2): s.d = e if s.d is None else s.join(s.d, e, k)
    def cut(s, e, k=.08): s.d = -s.join(-s.d, e, k)
    @staticmethod
    def join(a, b, k): h = np.clip(.5 + .5*(b - a)/k, 0, 1); return b*(1 - h) + a*h - k*h*(1 - h)
    def mesh(s, name, m):
        import openvdb
        g = openvdb.FloatGrid(1.0); g.copyFromArray(s.d.astype(np.float32)); v, q = g.convertToQuads(0.0)
        o = mesh(name, [tuple(p) for p in (v*s.H + s.lo).tolist()], [tuple(f) for f in q.tolist()], m, sub=0)
        k = o.modifiers.new('sm', 'SMOOTH'); k.factor = .5; k.iterations = int(.0072/s.H**2) + 2; return o
KEY, FILL, FRONT, WORLD, ROT, CAM = 950, 280, 0, .45, (0, 0, 0), 2.5       # light strengths, turn and camera height, set per icon below

def bulb(m, steel, z=0, k=1):          # glass and screw base, top at about z + 1.9
    g = [lathe('glass', [(.42, -.62), (.5, -.45), (.62, -.2), (.86, .12), (1.08, .5), (1.15, .85), (1.08, 1.22), (.86, 1.56), (.5, 1.8), (.2, 1.87)], m, cap0=True, cap1=True)]
    prof = [(.3, -.55), (.44, -.56)]
    for i in range(3): h = -.66 - .22*i; prof += [(.5, h), (.53, h - .06), (.5, h - .12), (.44, h - .17)]
    g.append(lathe('base', prof + [(.42, -1.34), (.3, -1.35)], steel, cap0=True, cap1=True))
    s = ball('shine', (-.72, -.72, 1.26), (.17, .07, .30), SHINE); s.rotation_euler = (radians(-22), radians(24), radians(-45)); g.append(s); return g
YEL, STEEL, WOOD, LEAD, SHINE = mat('yellow', 'ffc21a', .32), mat('steel', 'aeb6c2', .32), mat('wood', 'efc48c', .55), mat('lead', '1a2140', .45), mat('shine', 'fffbe8', .4)
if VAR == 'A':       # light bulb that ends in a pencil point
    bulb(YEL, STEEL)
    lathe('wood', [(.3, -1.28), (.47, -1.3), (.49, -1.36), (.36, -1.72), (.2, -2.14), (.1, -2.2)], WOOD, cap0=True, cap1=True)
    lathe('lead', [(.12, -2.0), (.235, -2.04), (.215, -2.12), (.11, -2.42), (.06, -2.49), (.02, -2.51)], LEAD, cap0=True, cap1=True)
    ROT = (0, 28, 0); KEY = 850
elif VAR == 'B':     # rubber duck from the bath, its beak is a pencil point
    INK = mat('ink', '0c0f1c', .3)
    F = Field(); F.add(F.ell((.25, 0, -.85), (1.5, 1.12, .92))); F.add(F.ell((1.55, 0, -.28), (.55, .5, .34), (0, -38, 0)), .35); F.add(F.ell((-.5, 0, .72), (1.02, .98, .98)), .22)
    F.add(F.ell((.55, -1.02, -.75), (.78, .26, .5), (0, -14, 0)), .06);
    F.mesh('duck', YEL)
    k = [lathe('wood', [(.2, .3), (.5, .28), (.54, .2), (.52, .1), (.40, -.24), (.27, -.60), (.2, -.62)], WOOD, cap0=True, cap1=True), lathe('lead', [(.2, -.50), (.30, -.53), (.29, -.60), (.13, -.98), (.07, -1.05), (.02, -1.07)], LEAD, cap0=True, cap1=True)]
    group('beak', k, (-1.42, 0, .62), (0, 84, 0), 1.0)
    for s in (-1, 1): ball('eye', (-1.02, s*.70, 1.02), (.19, .17, .24), INK); ball('glint', (-1.13, s*.84, 1.12), (.06, .05, .07), SHINE)
    ROT = (0, -4, 26); KEY = 850
else:                # bath tub with the idea sitting in it
    WHITE, WATER, GOLD = mat('tub', 'f4f1ea', .35), mat('water', '1f9be8', .25), mat('gold', 'e8a317', .32)
    ov = lambda x, y, z: (x*1.62, y*.98, z + .10*(x/1.2)**2 * max(0, min(1, (z + 1.2)/1.0)))
    lathe('tub', [(.3, -1.42), (.62, -1.42), (.86, -1.3), (1.02, -1.0), (1.12, -.55), (1.16, -.2), (1.24, -.1), (1.33, -.08), (1.37, .02), (1.33, .13), (1.22, .15), (1.1, .1), (1.04, -.1), (1.0, -.4)], WHITE, warp=ov, cap0=True)
    lathe('water', [(1.06, -.18), (.9, -.12), (.5, -.12), (.2, -.12)], WATER, warp=lambda x, y, z: (x*1.62, y*.98, z), cap1=True)
    for x in (-1.0, 1.0):
        for y in (-.5, .5): ball('foot', (x, y, -1.46), (.27, .25, .3), GOLD)
    b = bulb(YEL, STEEL); group('bulb', b, (.18, .05, .88), (0, 14, 0), .98)
    FOAM = mat('foam', 'eaf6ff', .4)
    for x, y, z, r in ((-1.25, -.35, .12, .34), (-.85, -.55, .1, .27), (-1.0, -.1, .3, .3), (1.25, -.4, .1, .3), (.98, -.62, .06, .22)): ball('foam', (x, y, z), (r,)*3, FOAM)
    ROT = (0, -5, 18); KEY = 760; FILL = 210; CAM = 4.5

# Camera and light
root = group('icon', [o for o in sc.objects if o.parent is None], (0, 0, 0), ROT)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
tgt = Vector((0, 0, 0)); cam.location = tgt + Vector((0, -20, CAM)); cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_width = 36; cam.data.lens = 36 * 20.1 / 4.95
def light(loc, e, s, col=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector((0, 0, -.2)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light((-5, -7, 7), KEY, 5, (1, .97, .92)); light((5, -5, .5), FILL, 6); light((3, 5, 5), 300, 3); light((-5, 3, 1), 120, 3)
if FRONT: light((-1.5, -11, 2.2), FRONT, 3.5)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = WORLD
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(samples); sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as e: print('CPU render:', e)
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.resolution_x = sc.render.resolution_y = int(size); sc.render.image_settings.color_mode = 'RGBA'
# Fit the object to the frame
from bpy_extras.object_utils import world_to_camera_view as view
sc.render.resolution_percentage = 100; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
for o in sc.objects:
    if o.type not in ('MESH', 'CURVE'): continue
    ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [view(sc, cam, ev.matrix_world @ v.co) for v in me.vertices]; ev.to_mesh_clear()
x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); z = .96 / max(x1 - x0, y1 - y0)
cam.data.lens *= z; cam.data.shift_x = ((x0 + x1)/2 - .5) * z; cam.data.shift_y = ((y0 + y1)/2 - .5) * z
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
