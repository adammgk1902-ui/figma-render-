"""Pro-tier demo shot: "Everything warm gives off tiny bits of energy."

Reference shot type (REFERENCE_ANALYSIS.md, shot 9): a macro field of thousands of copper spheres (atoms) that runs
to a hazy horizon; the camera dives from a high, wide view down to sphere height with very shallow depth of field;
red sparks (the film's heat motif) leave the spheres and streak upward with motion blur and bloom.

Everything is code: 10k instanced spheres (Geometry Nodes), CC0 HDRI (Poly Haven) for reflections, studio gradient
for the camera, area key + blue rim, real camera DOF + motion blur, compositor bloom + mist haze + slight lens
dispersion. 150 frames = 2.5 s at 60 fps.

Run (headless):  blender -b --factory-startup -noaudio -P pro/scenes/copper_field.py -- --out frames --start 1 --end 150
"""
import os, sys, math, random, glob
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import bpy
from mathutils import Vector
import blend_kit as K

FRAMES, FPS = 150, 60
a = K.args()
sc = K.reset()
K.setup_render(sc, a, FRAMES, FPS, motion_blur=0.5)

# ---------------------------------------------------------------- world (CC0 HDRI fetched by fetch_assets.py)
hdri = sorted(glob.glob(os.path.join(a.assets, "hdri", "*.hdr")) + glob.glob(os.path.join(a.assets, "hdri", "*.exr")))
if not hdri:
    raise SystemExit("no HDRI in %s/hdri - run pro/fetch_assets.py first" % a.assets)
K.world_hdri_gradient(sc, hdri[0], strength=0.45, rot_z=1.2, top=(0.05, 0.06, 0.08), horizon=(0.20, 0.23, 0.27))

# ---------------------------------------------------------------- the field: hex-packed copper spheres
rnd = random.Random(7)
R = 0.5
pts = []
row_h = 2 * R * math.sqrt(3) / 2
for j in range(int(-16 / row_h), int(140 / row_h)):
    y = j * row_h
    half = 14 + max(0.0, y) * 0.6          # wider far away so the field fills the frame to the horizon
    off = R if j % 2 else 0.0
    i0 = int(-half / (2 * R)); i1 = int(half / (2 * R))
    for i in range(i0, i1 + 1):
        x = i * 2 * R + off + rnd.uniform(-0.03, 0.03)
        pts.append((x, y + rnd.uniform(-0.03, 0.03), rnd.uniform(-0.07, 0.07)))
print("spheres:", len(pts))

copper = K.principled("Copper", (0.955, 0.60, 0.48), metal=1.0, rough=0.22, rough_var=0.08, bump=0.08, bump_scale=40)
proto = K.uv_sphere("SphereProto", r=R, seg=64, rings=32, mat=copper)
field = K.point_cloud("Field", pts)
K.instance_on_points(field, proto, 0.97, 1.02, seed=3)

# ---------------------------------------------------------------- lights: warm key, blue rim, soft top fill
K.area_light("Key", (5.0, -3.0, 7.0), (0, 8, 0), power=700, size=6, color=(1.0, 0.86, 0.72))
K.area_light("Rim", (-6.0, 40.0, 5.0), (0, 6, 0), power=2500, size=10, color=(0.55, 0.70, 1.0))
# dark oxidised-copper underlay: the gaps between packed spheres read as depth, not as sky
under = K.principled("Underlay", (0.08, 0.035, 0.02), metal=0.6, rough=0.6)
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 40, -0.32)); bpy.context.active_object.data.materials.append(under)

# ---------------------------------------------------------------- camera: high wide plain -> dive to macro (one eased move)
cam, tgt, foc = K.camera(sc, lens=32, fstop=1.4)
cam_path = [(0.6, -6.0, 6.5), (0.4, -2.0, 3.6), (0.15, 2.2, 1.55), (0.0, 4.2, 1.02)]
tgt_path = [(0.0, 14.0, 0.0), (0.0, 13.0, 0.2), (0.0, 12.0, 0.35), (0.0, 11.0, 0.45)]
_h = min(pts, key=lambda p: (p[0] - 0.0) ** 2 + (p[1] - 7.1) ** 2)
HERO = (_h[0], _h[1], _h[2] + 0.1)   # a real sphere: the focus lands on it and Remotion pins the label to it

def prog(f):
    return K.ease_in_out_cubic((f - 1) / (FRAMES - 1))

def drift(f, amp):            # low-amplitude handheld drift (seeded sines = deterministic)
    t = f / FPS
    return (amp * (math.sin(t * 1.7 + 0.3) * 0.6 + math.sin(t * 3.1 + 1.1) * 0.4),
            0.0, amp * (math.sin(t * 2.3 + 2.0) * 0.6 + math.sin(t * 4.3) * 0.4))

K.key_path(cam, FRAMES, lambda f: Vector(K.catmull(cam_path, prog(f))) + Vector(drift(f, 0.012)))
K.key_path(tgt, FRAMES, lambda f: Vector(K.catmull(tgt_path, prog(f))))
# focus pull: starts far (whole plain sharp-ish), lands on the hero sphere as the camera arrives
K.key_path(foc, FRAMES, lambda f: Vector(K.lerp3((0.0, 16.0, 0.0), HERO, K.ease_in_out_sine(K.clamp((f - 40) / 100)))))
# lens breathes from 32 mm to 50 mm during the dive (feels like the macro push in the reference)
for f in range(1, FRAMES + 1):
    cam.data.lens = K.lerp(32, 50, prog(f)); cam.data.keyframe_insert("lens", frame=f)
    cam.data.dof.aperture_fstop = K.lerp(2.8, 1.6, prog(f)); cam.data.keyframe_insert("dof.aperture_fstop", frame=f)

# ---------------------------------------------------------------- red sparks: heat leaving the spheres
spark_mat = K.emissive("Spark", (1.0, 0.16, 0.06), 25.0)
rs = random.Random(11)
SPARKS = 36
for s in range(SPARKS):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.035)
    sp = bpy.context.active_object; sp.name = f"Spark{s:02d}"; sp.data.materials.append(spark_mat)
    sp.visible_shadow = False                      # emitters, not occluders
    x0 = rs.uniform(-2.6, 2.6); y0 = rs.uniform(5.0, 16.0)
    born = rs.uniform(-30, FRAMES - 40); life = rs.uniform(45, 85)
    vz = rs.uniform(1.6, 3.0); vx = rs.uniform(-0.25, 0.25); vy = rs.uniform(-0.3, 0.2)
    def loc(f, x0=x0, y0=y0, born=born, vz=vz, vx=vx, vy=vy):
        t = max(0.0, (f - born) / FPS)
        return Vector((x0 + vx * t + 0.05 * math.sin(t * 9 + x0), y0 + vy * t, 0.45 + vz * t - 0.25 * t * t))
    def scl(f, born=born, life=life, vz=vz):
        u = (f - born) / life
        env = 0.0 if u <= 0 or u >= 1 else math.sin(math.pi * u) ** 0.6      # fade in AND out (no pops)
        return Vector((env, env, env * (2.5 + vz * 1.5)))                    # stretched along travel
    K.key_path(sp, FRAMES, loc)
    K.key_path(sp, FRAMES, scl, data_path="scale")

# ---------------------------------------------------------------- compositor + render
K.compositor(sc, mist=(14.0, 100.0), haze_color=(0.20, 0.23, 0.27), haze_amount=0.75, bloom=0.5, bloom_threshold=3.0, dispersion=0.01)
if a.track:
    hero = bpy.data.objects.new("HeroAnchor", None); sc.collection.objects.link(hero); hero.location = HERO
    K.write_track(sc, {"hero": hero, "spark_zone": (0.0, 9.0, 1.6)}, a.track, FPS)
K.render(sc, a)
