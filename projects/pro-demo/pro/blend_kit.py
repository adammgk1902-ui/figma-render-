"""blend_kit: shared helpers for Pro-tier Blender shots (Blender 4.2 LTS, headless, Cycles CPU).

A Pro-tier shot is ONE python file in pro/scenes/ that builds the whole scene from code (no .blend files are
committed), then calls kit.render(...). It runs headless:

  blender -b --factory-startup -noaudio -P pro/scenes/<shot>.py -- --out frames --start 1 --end 150 \
          --samples 64 --assets pro/assets [--track track.json] [--pct 100] [--still 75]

Design rules (see SYSTEM.md "Pro tier"):
  * deterministic: every random draw is seeded, every motion is a pure function of the frame (keyframes written
    by python), so any chunk of frames renders identically on any runner.
  * 9:16 1080x1920, 60 fps, AgX view transform, Cycles + OpenImageDenoise, real DOF and motion blur in camera.
  * bloom, mist/haze and lens dispersion are done in Blender's compositor; captions/labels/cards are NOT rendered
    here: Remotion composites them on top (track.json gives Remotion the on-screen position of anchors).
"""
import sys, os, json, math, argparse
import bpy
from mathutils import Vector

# ---------------------------------------------------------------- args
def args():
    """--still N renders one frame; the workflow's frame_list mode passes --start N --end N per runner."""
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--out", default="frames")
    p.add_argument("--start", type=int, default=1)
    p.add_argument("--end", type=int, default=0)       # 0 = scene end
    p.add_argument("--samples", type=int, default=64)
    p.add_argument("--pct", type=int, default=100)     # resolution percentage (50 for fast look-dev)
    p.add_argument("--assets", default=os.path.join(os.path.dirname(__file__), "assets"))
    p.add_argument("--track", default="")              # write anchor screen positions for every frame
    p.add_argument("--still", type=int, default=0)     # render only this frame (look-dev)
    p.add_argument("--engine", default="CYCLES")       # CYCLES | BLENDER_EEVEE_NEXT (needs a GPU/GL context)
    return p.parse_args(argv)

# ---------------------------------------------------------------- scene setup
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    if sc.world is None:
        sc.world = bpy.data.worlds.new("World")
    return sc

def setup_render(sc, a, frames, fps=60, w=1080, h=1920, motion_blur=0.5):
    r = sc.render
    r.engine = a.engine
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, a.pct
    r.fps = fps
    sc.frame_start, sc.frame_end = 1, frames
    r.use_motion_blur = motion_blur > 0
    r.motion_blur_shutter = motion_blur
    r.film_transparent = False
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    r.image_settings.color_depth = "8"
    r.use_persistent_data = True          # keep BVH/textures between frames of one chunk (big speed-up)
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    if a.engine == "CYCLES":
        c = sc.cycles
        c.device = "CPU"
        c.samples = a.samples
        c.use_adaptive_sampling = True
        c.adaptive_threshold = 0.02
        c.use_denoising = True
        c.denoiser = "OPENIMAGEDENOISE"
        c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 8, 3, 4, 6
        c.caustics_reflective = c.caustics_refractive = False
        c.blur_glossy = 1.0                 # filter glossy: kills fireflies on polished metal
        c.sample_clamp_indirect = 4.0
        sc.render.threads_mode = "AUTO"

# ---------------------------------------------------------------- world: HDRI for light/reflections, gradient for the camera
def world_hdri_gradient(sc, hdri_path, strength=1.0, rot_z=0.0, top=(0.20, 0.23, 0.28), horizon=(0.55, 0.60, 0.66), cam_strength=1.0):
    """Lights the scene with a CC0 HDRI (real reflections) while the camera sees a clean studio gradient (the
    reference's grey-blue cyclorama look). Light Path 'Is Camera Ray' switches between them."""
    wd = sc.world
    wd.use_nodes = True
    nt = wd.node_tree
    nt.nodes.clear()
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    mp = N.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, rot_z)
    env = N.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(hdri_path)
    bg_h = N.new("ShaderNodeBackground"); bg_h.inputs["Strength"].default_value = strength
    sep = N.new("ShaderNodeSeparateXYZ")
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[0].color = (*horizon, 1)
    ramp.color_ramp.elements[1].position = 0.55; ramp.color_ramp.elements[1].color = (*top, 1)
    bg_c = N.new("ShaderNodeBackground"); bg_c.inputs["Strength"].default_value = cam_strength
    lp = N.new("ShaderNodeLightPath")
    mix = N.new("ShaderNodeMixShader")
    out = N.new("ShaderNodeOutputWorld")
    L.new(tc.outputs["Generated"], mp.inputs["Vector"]); L.new(mp.outputs["Vector"], env.inputs["Vector"])
    L.new(env.outputs["Color"], bg_h.inputs["Color"])
    L.new(tc.outputs["Generated"], sep.inputs["Vector"]); L.new(sep.outputs["Z"], ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], bg_c.inputs["Color"])
    L.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    L.new(bg_h.outputs["Background"], mix.inputs[1]); L.new(bg_c.outputs["Background"], mix.inputs[2])
    L.new(mix.outputs["Shader"], out.inputs["Surface"])
    return wd

# ---------------------------------------------------------------- materials
def principled(name, base, metal=0.0, rough=0.4, coat=0.0, emission=None, estrength=0.0, rough_var=0.0, bump=0.0, bump_scale=60.0):
    """Principled BSDF with optional per-instance roughness variation (Object Info > Random, works for
    geometry-node instances) and a fine noise bump (micro-scratches) so metals never look CG-perfect."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    if emission:
        b.inputs["Emission Color"].default_value = (*emission, 1)
        b.inputs["Emission Strength"].default_value = estrength
    if rough_var > 0:
        oi = N.new("ShaderNodeObjectInfo"); mr = N.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = rough - rough_var; mr.inputs["To Max"].default_value = rough + rough_var
        L.new(oi.outputs["Random"], mr.inputs["Value"]); L.new(mr.outputs["Result"], b.inputs["Roughness"])
        # tiny hue/brightness variation per instance too
        hsv = N.new("ShaderNodeHueSaturation"); hsv.inputs["Color"].default_value = (*base, 1)
        mv = N.new("ShaderNodeMapRange"); mv.inputs["To Min"].default_value = 0.85; mv.inputs["To Max"].default_value = 1.1
        L.new(oi.outputs["Random"], mv.inputs["Value"]); L.new(mv.outputs["Result"], hsv.inputs["Value"])
        L.new(hsv.outputs["Color"], b.inputs["Base Color"])
    if bump > 0:
        nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = bump_scale; nz.inputs["Detail"].default_value = 8
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = 0.02
        L.new(nz.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m

def emissive(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs["Color"].default_value = (*color, 1); e.inputs["Strength"].default_value = strength
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(e.outputs[0], o.inputs["Surface"])
    return m

# ---------------------------------------------------------------- geometry
def point_cloud(name, pts):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in pts], [], []); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob

def instance_on_points(points_ob, inst_mesh_ob, scale_min=0.95, scale_max=1.05, seed=0):
    """Geometry Nodes: instance a mesh on every vertex of points_ob with a seeded random scale and Z rotation.
    Cycles renders instances without copying geometry, so 10k-100k objects stay cheap."""
    ng = bpy.data.node_groups.new(points_ob.name + "_GN", "GeometryNodeTree")
    ng.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    N, L = ng.nodes, ng.links
    gi = N.new("NodeGroupInput"); go = N.new("NodeGroupOutput")
    oi = N.new("GeometryNodeObjectInfo"); oi.inputs["Object"].default_value = inst_mesh_ob
    iop = N.new("GeometryNodeInstanceOnPoints")
    rs = N.new("FunctionNodeRandomValue"); rs.data_type = "FLOAT"
    rs.inputs[2].default_value = scale_min; rs.inputs[3].default_value = scale_max; rs.inputs["Seed"].default_value = seed
    rr = N.new("FunctionNodeRandomValue"); rr.data_type = "FLOAT_VECTOR"
    rr.inputs[0].default_value = (0, 0, 0); rr.inputs[1].default_value = (0, 0, 6.283); rr.inputs["Seed"].default_value = seed + 1
    L.new(gi.outputs[0], iop.inputs["Points"])
    L.new(oi.outputs["Geometry"], iop.inputs["Instance"])
    L.new(rs.outputs[1], iop.inputs["Scale"])          # outputs[1] = Float value
    L.new(rr.outputs[0], iop.inputs["Rotation"])      # outputs[0] = Vector value
    L.new(iop.outputs["Instances"], go.inputs[0])
    mod = points_ob.modifiers.new("instances", "NODES"); mod.node_group = ng
    inst_mesh_ob.hide_render = True; inst_mesh_ob.hide_viewport = True
    return mod

def uv_sphere(name, r=0.5, seg=64, rings=32, mat=None, loc=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=loc)
    ob = bpy.context.active_object; ob.name = name
    bpy.ops.object.shade_smooth()
    if mat: ob.data.materials.append(mat)
    return ob

# ---------------------------------------------------------------- lights and camera
def area_light(name, loc, target, power, size, color=(1, 1, 1), shape="DISK"):
    ld = bpy.data.lights.new(name, "AREA"); ld.energy = power; ld.size = size; ld.shape = shape; ld.color = color
    ob = bpy.data.objects.new(name, ld); bpy.context.scene.collection.objects.link(ob)
    ob.location = loc; look_at(ob, target)
    return ob

def look_at(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

def camera(sc, lens=50, fstop=2.0, sensor=36):
    cd = bpy.data.cameras.new("Cam"); cd.lens = lens; cd.sensor_width = sensor; cd.sensor_fit = "VERTICAL"
    cd.sensor_height = sensor; cd.clip_start = 0.02; cd.clip_end = 500
    cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.aperture_blades = 7; cd.dof.aperture_ratio = 1.0
    cam = bpy.data.objects.new("Cam", cd); sc.collection.objects.link(cam); sc.camera = cam
    tgt = bpy.data.objects.new("CamTarget", None); sc.collection.objects.link(tgt)
    foc = bpy.data.objects.new("Focus", None); sc.collection.objects.link(foc)
    cd.dof.focus_object = foc
    c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    return cam, tgt, foc

# ---------------------------------------------------------------- easing (same names as src/kit/motion.ts)
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease_in_out_cubic(t): t = clamp(t); return 4 * t * t * t if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2
def ease_out_cubic(t): t = clamp(t); return 1 - (1 - t) ** 3
def ease_in_out_sine(t): t = clamp(t); return -(math.cos(math.pi * t) - 1) / 2
def lerp(a, b, t): return a + (b - a) * t
def lerp3(a, b, t): return tuple(lerp(x, y, t) for x, y in zip(a, b))
def catmull(points, t):
    """Catmull-Rom through a list of 3-tuples, t in 0..1 (uniform)."""
    n = len(points) - 1; t = clamp(t) * n; i = min(int(t), n - 1); u = t - i
    p0 = points[max(i - 1, 0)]; p1 = points[i]; p2 = points[i + 1]; p3 = points[min(i + 2, n)]
    return tuple(0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u ** 3)
                 for a, b, c, d in zip(p0, p1, p2, p3))

def key_path(ob, frames, fn, data_path="location"):
    """Bake fn(frame)->value into keyframes on every frame (pure function of frame = chunk-safe)."""
    for f in range(1, frames + 1):
        setattr(ob, data_path, fn(f)); ob.keyframe_insert(data_path=data_path, frame=f)
    if ob.animation_data and ob.animation_data.action:
        for fc in ob.animation_data.action.fcurves:
            for k in fc.keyframe_points: k.interpolation = "LINEAR"   # values are already eased per frame

# ---------------------------------------------------------------- compositor: bloom + mist haze + lens dispersion
def compositor(sc, mist=(4.0, 60.0), haze_color=(0.55, 0.60, 0.66), haze_amount=0.85, bloom=0.6, bloom_threshold=3.0, dispersion=0.012):
    """bloom_threshold is in scene-linear units: keep it ABOVE the brightest metal highlight (3+) so only emitters
    (sparks, LEDs) bloom. A threshold of 1 blooms every lit surface and washes the whole frame milky (demo v1 bug)."""
    vl = sc.view_layers[0]; vl.use_pass_mist = True
    sc.world.mist_settings.start, sc.world.mist_settings.depth = mist; sc.world.mist_settings.falloff = "QUADRATIC"
    sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links
    rl = N.new("CompositorNodeRLayers")
    mm = N.new("CompositorNodeMath"); mm.operation = "MULTIPLY"; mm.inputs[1].default_value = haze_amount
    mix = N.new("CompositorNodeMixRGB"); mix.blend_type = "MIX"; mix.inputs[2].default_value = (*haze_color, 1)
    L.new(rl.outputs["Mist"], mm.inputs[0]); L.new(mm.outputs[0], mix.inputs["Fac"]); L.new(rl.outputs["Image"], mix.inputs[1])
    last = mix.outputs[0]
    if bloom > 0:
        g = N.new("CompositorNodeGlare")
        try:
            g.glare_type = "BLOOM"          # Blender 4.2+
        except TypeError:
            g.glare_type = "FOG_GLOW"
        g.quality = "HIGH"; g.threshold = bloom_threshold; g.mix = bloom - 1.0     # mix -1..1 (0 = 50/50)
        try: g.size = 8
        except Exception: pass
        L.new(last, g.inputs["Image"]); last = g.outputs["Image"]
    if dispersion > 0:
        ld = N.new("CompositorNodeLensdist"); ld.use_fit = True
        ld.inputs["Dispersion"].default_value = dispersion; ld.inputs["Distortion"].default_value = 0.0
        L.new(last, ld.inputs["Image"]); last = ld.outputs["Image"]
    comp = N.new("CompositorNodeComposite"); L.new(last, comp.inputs["Image"])

# ---------------------------------------------------------------- anchors for Remotion (numbers/labels attached to 3D objects)
def write_track(sc, anchors, path, fps):
    """anchors: {name: object or (x,y,z)}. Writes per-frame normalized screen coords (x right, y DOWN, 0..1) and
    camera depth, so Remotion's Callout can pin a label/number to the object exactly as Blender framed it."""
    from bpy_extras.object_utils import world_to_camera_view
    out = {"fps": fps, "width": sc.render.resolution_x, "height": sc.render.resolution_y, "frames": sc.frame_end, "anchors": {}}
    for k in anchors: out["anchors"][k] = []
    for f in range(sc.frame_start, sc.frame_end + 1):
        sc.frame_set(f)
        for k, a in anchors.items():
            p = a.matrix_world.translation if hasattr(a, "matrix_world") else Vector(a)
            v = world_to_camera_view(sc, sc.camera, p)
            out["anchors"][k].append([round(v.x, 5), round(1 - v.y, 5), round(v.z, 4)])
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    json.dump(out, open(path, "w"))

# ---------------------------------------------------------------- render
def render(sc, a):
    os.makedirs(a.out, exist_ok=True)
    if a.still:
        sc.frame_set(a.still); sc.render.filepath = os.path.join(a.out, f"still_{a.still:04d}.png")
        bpy.ops.render.render(write_still=True); return
    sc.frame_start = max(1, a.start); sc.frame_end = a.end if a.end else sc.frame_end
    sc.render.filepath = os.path.join(a.out, "")          # -> out/0001.png ...
    bpy.ops.render.render(animation=True)
