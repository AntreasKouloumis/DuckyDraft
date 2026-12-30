# Draws the DuckyDraft icon: blender -b --factory-startup -P "DuckyDraft light bulb.py" -- out.png 1024 128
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
# A light bulb that ends in a pencil point
BULB = mat('bulb', 'ffb81c', .34, coat=.35); METAL = mat('metal', 'c9d3e2', .32); METAL.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .55; WOOD = mat('wood', 'f3cf98', .5); LEAD = mat('lead', '1a2340', .4); SHINE = mat('shine', 'fffbe8', .4)
bulb = lathe('bulb', [(.001, 2.02), (.35, 1.98), (.72, 1.82), (1.02, 1.55), (1.19, 1.18), (1.20, .80), (1.06, .42), (.84, .08), (.66, -.22), (.58, -.45), (.56, -.62)], BULB, cap0=True)
b = BULB.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = lin('ff9a08'); b.inputs['Emission Strength'].default_value = .22
prof = [(.50, -.50)]
for i in range(3): z = -.60 - i*.25; prof += [(.62, z), (.685, z - .06), (.685, z - .14), (.62, z - .20)]
cap = lathe('cap', prof + [(.60, -1.36), (.50, -1.38)], METAL)
wood = lathe('wood', [(.40, -1.30), (.565, -1.33), (.555, -1.42), (.40, -1.78), (.235, -2.14), (.18, -2.16)], WOOD); lead = lathe('lead', [(.18, -2.08), (.225, -2.13), (.20, -2.21), (.10, -2.41), (.04, -2.47), (.001, -2.48)], LEAD)
d = Vector((-.55, -.95, .42)).normalized(); shine = ball('shine', Vector((0, 0, 1.0)) + Vector((d.x*1.17, d.y*1.17, d.z*1.02)), (.15, .06, .30), SHINE); shine.rotation_euler = d.to_track_quat('-Y', 'Z').to_euler()
group('all', [bulb, cap, wood, lead, shine], (0, 0, 0), (4, 34, 0), 1)

# Camera and light
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
tgt = Vector((0, 0, -.02)); cam.location = tgt + Vector((0, -20, 2.5)); cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_width = 36; cam.data.lens = 36 * 20.1 / 4.87
# The object is measured from the camera, then centred so that its longest side almost touches the edge
from bpy_extras.object_utils import world_to_camera_view as seen
sc.render.resolution_x = sc.render.resolution_y = 1000; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
for o in sc.objects:
    if o.type in ('MESH', 'CURVE'):
        e = o.evaluated_get(dg); me = e.to_mesh(); P += [seen(sc, cam, o.matrix_world @ v.co) for v in me.vertices]; e.to_mesh_clear()
x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); k = max(x1 - x0, y1 - y0) / .97
cam.data.lens /= k; cam.data.shift_x = ((x0 + x1) / 2 - .5) / k; cam.data.shift_y = ((y0 + y1) / 2 - .5) / k
def light(loc, e, s, col=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector((0, 0, -.2)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light((-5, -6, 8), 760, 4, (1, .97, .92)); light((5, -5, .5), 210, 6); light((3, 5, 5), 300, 3); light((-5, 3, 1), 120, 3)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(samples); sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as e: print('CPU render:', e)
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.resolution_x = sc.render.resolution_y = int(size); sc.render.image_settings.color_mode = 'RGBA'
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
