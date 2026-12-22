import bpy, math, random, sys
from mathutils import Vector
random.seed(42)
argv = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
A={}
i=0
while i<len(argv):
    if argv[i].startswith("--"):
        k=argv[i][2:]; v=argv[i+1] if i+1<len(argv) and not argv[i+1].startswith("--") else "1"; A[k]=v; i+=2 if v!="1" else 1
    else: i+=1
MODE=A.get("mode","motion"); OUT=A.get("out","out/frames")
START=int(A.get("start",1)); END=int(A.get("end",180)); SAMPLES=int(A.get("samples",64))
PCT=int(A.get("pct",100)); ENGINE=A.get("engine","eevee")

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- materials (true PBR, procedural micro-surface) ----------
def pbr(name, color, metallic, rough, noise_scale=18.0, bump=0.015, rough_var=0.14, aniso=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    if "Anisotropic" in bsdf.inputs: bsdf.inputs["Anisotropic"].default_value = aniso
    tex = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 5.0
    noise.inputs["Roughness"].default_value = 0.8
    nt.links.new(tex.outputs["Object"], noise.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value = 0.25; ramp.inputs["From Max"].default_value = 0.75
    ramp.inputs["To Min"].default_value = max(0.03, rough-rough_var)
    ramp.inputs["To Max"].default_value = min(0.95, rough+rough_var)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Value"])
    nt.links.new(ramp.outputs["Result"], bsdf.inputs["Roughness"])
    bmp = nt.nodes.new("ShaderNodeBump"); bmp.inputs["Strength"].default_value = 0.35
    bmp.inputs["Distance"].default_value = bump
    nt.links.new(noise.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    return m

GOLD   = pbr("brushed_gold",  (0.74,0.43,0.09), 1.0, 0.21, 26, 0.010, 0.12, 0.55)
GOLD2  = pbr("gold_dark",     (0.52,0.29,0.06), 1.0, 0.30, 20, 0.012, 0.14, 0.4)
COPPER = pbr("copper",        (0.72,0.33,0.16), 1.0, 0.30, 30, 0.008, 0.12, 0.5)
SILVER = pbr("machined_alu",  (0.78,0.80,0.83), 1.0, 0.24, 60, 0.006, 0.10, 0.6)
STEEL  = pbr("brushed_steel", (0.45,0.48,0.52), 1.0, 0.38, 40, 0.010, 0.15, 0.5)
BLACK  = pbr("black_anodized",(0.035,0.038,0.045),0.85,0.42, 34, 0.008, 0.16)
DARK   = pbr("dark_hole",     (0.008,0.008,0.01),0.4, 0.7, 10, 0.0, 0.05)
FROST  = pbr("frost",         (0.88,0.93,1.0),   0.0, 0.55, 90, 0.05, 0.25)
CHIP   = pbr("chip",          (0.05,0.06,0.09),  0.6, 0.32, 12, 0.004, 0.1)
CABLE_D= pbr("cable_dark",    (0.10,0.10,0.12),  0.9, 0.45, 20, 0.005, 0.15)

def emissive(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes=True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*color,1)
    b.inputs["Emission Color"].default_value=(*color,1)
    b.inputs["Emission Strength"].default_value=strength
    return m
GLOW_WARM = emissive("softbox_warm",(1.0,0.82,0.58),6.0)
GLOW_COOL = emissive("softbox_cool",(0.55,0.72,1.0),4.0)
GLOW_WHITE= emissive("softbox_white",(1,1,1),3.0)
SPARK = emissive("frost_spark",(0.85,0.93,1.0),1.4)
STAR  = emissive("star",(0.75,0.83,1.0),0.9)

# ---------- geometry helpers ----------
def cyl(name, loc, radius, depth, mat, verts=24, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    o=bpy.context.object; o.name=name
    if mat: o.data.materials.append(mat)
    bpy.ops.object.shade_smooth_by_angle(angle=0.6)
    return o
def box(name, loc, scale, mat, rot=(0,0,0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o=bpy.context.object; o.name=name; o.scale=scale
    bpy.ops.object.transform_apply(scale=True)
    if mat: o.data.materials.append(mat)
    if bevel>0:
        mod=o.modifiers.new("bev","BEVEL"); mod.width=bevel; mod.segments=3
        bpy.ops.object.shade_smooth()
    return o
def torus(name, loc, major, minor, mat, rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor,
        major_segments=72, minor_segments=12, location=loc, rotation=rot)
    o=bpy.context.object; o.name=name
    if mat: o.data.materials.append(mat)
    bpy.ops.object.shade_smooth(); return o
def cable(pts, radius, mat):
    cu=bpy.data.curves.new("cable","CURVE"); cu.dimensions='3D'
    cu.bevel_depth=radius; cu.bevel_resolution=1; cu.resolution_u=6
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for bp,p in zip(sp.bezier_points,pts):
        bp.co=p; bp.handle_left_type='AUTO'; bp.handle_right_type='AUTO'
    o=bpy.data.objects.new("cable",cu); sc.collection.objects.link(o)
    cu.materials.append(mat); return o
def rod(p1,p2,radius,mat,verts=12):
    p1,p2=Vector(p1),Vector(p2); d=p2-p1
    o=cyl("rod",(p1+p2)/2,radius,d.length,mat,verts)
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized())
    return o

# ---------- THE HERO: dilution refrigerator golden chandelier ----------
plates=[(2.75,1.62),(2.02,1.52),(1.29,1.42),(0.56,1.30),(-0.17,1.16)]
for i,(z,r) in enumerate(plates):
    cyl(f"plate{i}",(0,0,z),r,0.13,GOLD if i%2==0 else GOLD2,96)
    torus(f"plate_edge{i}",(0,0,z+0.045),r-0.015,0.028,GOLD)
    torus(f"plate_edge_b{i}",(0,0,z-0.045),r-0.015,0.022,GOLD2)
    # machined hole pattern on top face (dark insets)
    for ring,rr,n in [(0,0.42*r,10),(1,0.66*r,18),(2,0.86*r,26)]:
        for k in range(n):
            a=2*math.pi*k/n + ring*0.35
            cyl("hole",(rr*math.cos(a),rr*math.sin(a),z+0.052),0.030,0.012,DARK,12)
    # screws around rim
    for k in range(20):
        a=2*math.pi*k/20+0.15
        x,y=(r-0.10)*math.cos(a),(r-0.10)*math.sin(a)
        cyl("screw",(x,y,z+0.055),0.034,0.022,SILVER,16)
        box("screw_slot",(x,y,z+0.067),(0.026,0.006,0.004),DARK,(0,0,a))

# central column + support rods
cyl("column",(0,0,1.3),0.09,3.4,GOLD2,32)
for k in range(4):
    a=0.15+k*math.pi/2
    rod((1.45*math.cos(a),1.45*math.sin(a),2.95),(1.02*math.cos(a),1.02*math.sin(a),-0.35),0.026,GOLD2,16)

# between plates: black attenuator cylinders + hex nuts + dense coax cables
for lvl in range(4):
    z_top,_=plates[lvl]; z_bot,r_bot=plates[lvl+1]
    zm=(z_top+z_bot)/2; gap=z_top-z_bot-0.10
    for ring_r,n in [(0.58,12),(0.88,18),(1.14,22)]:
        if ring_r>r_bot-0.08: continue
        for k in range(n):
            a=2*math.pi*k/n + lvl*0.22 + ring_r
            x,y=ring_r*math.cos(a),ring_r*math.sin(a)
            if random.random()<0.72:  # attenuator body
                cyl("atten",(x,y,zm),0.052,gap*0.62,BLACK,20)
                cyl("atten_cap",(x,y,zm+gap*0.36),0.058,0.05,SILVER,20)
                cyl("atten_cap",(x,y,zm-gap*0.36),0.058,0.05,GOLD,20)
                cyl("hexnut",(x,y,z_top-0.09),0.045,0.055,GOLD2,6)
            # coax cable with slight sway
            sway=random.uniform(-0.05,0.05)
            mat=random.choice([COPPER,COPPER,SILVER,CABLE_D,GOLD2])
            cable([(x,y,z_top-0.05),(x+sway,y+sway*0.6,zm),(x,y,z_bot+0.05)],
                  random.uniform(0.009,0.016),mat)
    # extra loose hanging cable loops
    for k in range(16):
        a=random.uniform(0,2*math.pi); rr=random.uniform(0.4,r_bot-0.1)
        x,y=rr*math.cos(a),rr*math.sin(a)
        cable([(x,y,z_top-0.05),(x*1.06,y*1.06,zm-random.uniform(0,0.12)),
               (x*0.92,y*0.92,z_bot+0.05)],0.010,random.choice([COPPER,SILVER,CABLE_D]))

# top: mounting flange + thick looms exiting frame
cyl("top_flange",(0,0,3.10),0.92,0.14,GOLD2,72)
torus("top_ring",(0,0,3.02),0.90,0.04,GOLD)
for k in range(7):
    a=2*math.pi*k/7+0.4; x,y=0.42*math.cos(a),0.42*math.sin(a)
    cable([(x,y,3.17),(x*1.5,y*1.5,3.62),(x*2.6,y*2.6,4.05),(x*3.4,y*3.4,4.75)],0.042,
          DARK)
for k in range(10):
    a=2*math.pi*k/10+0.3
    cyl("top_bolt",(0.80*math.cos(a),0.80*math.sin(a),3.20),0.045,0.06,GOLD,6)

# bottom: cables converge to copper chip package
for k in range(36):
    a=2*math.pi*k/36; rr=random.uniform(0.55,1.0)
    x,y=rr*math.cos(a),rr*math.sin(a)
    cable([(x,y,-0.22),(x*0.75,y*0.75,-0.62),(x*0.34,y*0.34,-0.98)],
          0.011,random.choice([COPPER,GOLD2,SILVER]))
box("chip_box",(0,0,-1.22),(0.42,0.42,0.26),COPPER,bevel=0.03)
box("chip_face",(0,-0.425,-1.22),(0.26,0.012,0.16),CHIP,bevel=0.01)
box("chip_die",(0,-0.44,-1.22),(0.13,0.010,0.085),SILVER,bevel=0.008)
for k in range(9):  # gold pins
    x=-0.32+k*0.08
    cyl("pin",(x,0,-1.53),0.014,0.10,GOLD,10)
torus("chip_ring",(0,0,-0.94),0.30,0.035,GOLD)

# frost: clustered rough white on plate rims + top flange
for i,(z,r) in enumerate(plates):
    for k in range(26):
        a=random.uniform(0,2*math.pi); rr=r-random.uniform(0,0.16)
        s=random.uniform(0.008,0.028)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=s,
            location=(rr*math.cos(a),rr*math.sin(a),z+0.055))
        o=bpy.context.object; o.scale=(1,1,random.uniform(0.4,0.8))
        o.data.materials.append(FROST if random.random()<0.8 else SPARK)

# ---------- environment: lab depth + stars/dust ----------
# background truss silhouettes
for x in (-4.6,-3.4,3.6,4.8):
    box("truss",(x,6.5,1.2),(0.09,0.09,4.6),DARK)
box("back_wall",(0,7.5,1.2),(9,0.1,6),pbr("wall",(0.0025,0.0035,0.007),0.0,0.95,6,0.02,0.1))
for k in range(150):  # dust / stars with depth
    x=random.uniform(-6,6); y=random.uniform(1.5,6.5); z=random.uniform(-2.4,4.6)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(0.005,0.018),location=(x,y,z))
    bpy.context.object.data.materials.append(STAR if random.random()<0.6 else SPARK)
for k in range(50):  # near dust, catches DOF
    x=random.uniform(-3,3); y=random.uniform(-4.5,-2.0); z=random.uniform(-1.5,3.5)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(0.006,0.016),location=(x,y,z))
    bpy.context.object.data.materials.append(SPARK)

# foreground macro blur elements (edges, out of focus)
cyl("fg_left",(-2.9,-5.2,-0.6),0.5,3.0,GOLD2,48)
cyl("fg_right",(3.35,-5.4,2.6),0.34,2.2,BLACK,48)
torus("fg_ring",(-2.9,-5.2,0.55),0.5,0.06,GOLD)

# ---------- world + studio softboxes (HDRI substitute) + lights ----------
world=bpy.data.worlds.new("W"); sc.world=world; world.use_nodes=True
bg=world.node_tree.nodes["Background"]
bg.inputs[0].default_value=(0.002,0.004,0.010,1); bg.inputs[1].default_value=0.4
def softbox(loc,scale,mat,rot):
    bpy.ops.mesh.primitive_plane_add(location=loc,rotation=rot)
    o=bpy.context.object; o.scale=scale; o.data.materials.append(mat)
    o.visible_camera=False; o.visible_shadow=False
    return o
softbox((5,-3,4),(3.2,2.2,1),GLOW_WARM,(math.radians(65),0,math.radians(35)))
softbox((-5,-2,2),(2.6,3.4,1),GLOW_COOL,(math.radians(75),0,math.radians(-55)))
softbox((0,-6,5.5),(4.5,1.4,1),GLOW_WHITE,(math.radians(55),0,0))
softbox((0,4,5),(4,2,1),GLOW_COOL,(math.radians(-40),0,0))
def area(loc,energy,size,color,rot):
    ld=bpy.data.lights.new("L","AREA"); ld.energy=energy; ld.shape='RECTANGLE'
    ld.size=size; ld.size_y=size*0.7; ld.color=color
    o=bpy.data.objects.new("L",ld); sc.collection.objects.link(o)
    o.location=loc; o.rotation_euler=rot; return o
area((4.5,-4,5),900,3.5,(1.0,0.85,0.66),(math.radians(55),0,math.radians(38)))
area((-5,-3,2.5),550,3.0,(0.62,0.76,1.0),(math.radians(70),0,math.radians(-52)))
area((0,-7,0.8),260,4.0,(0.92,0.95,1.0),(math.radians(88),0,0))
pt=bpy.data.lights.new("spark","POINT"); pt.energy=60; pt.color=(0.8,0.9,1.0)
po=bpy.data.objects.new("spark",pt); sc.collection.objects.link(po); po.location=(1.8,-2.2,-0.6)

# ---------- camera macro DOF ----------
cam=bpy.data.cameras.new("Cam"); cam.lens=58; cam.clip_start=0.1; cam.clip_end=60
cam.dof.use_dof=True; cam.dof.aperture_fstop=2.4
co=bpy.data.objects.new("Cam",cam); sc.collection.objects.link(co); sc.camera=co
focus=bpy.data.objects.new("focus",None); sc.collection.objects.link(focus)
cam.dof.focus_object=focus
co.rotation_mode='QUATERNION'
# ONE continuous dive: wide hero -> orbit plates -> through cables -> chip macro. No cuts.
KEYS=[  # frame, cam loc, look target, focus point, lens
 (1,   (3.6,-12.2,2.0),  (0,0,1.18),    (0,-0.6,0.9),   58),
 (38,  (4.4,-8.8,2.35),  (0,0,1.35),    (0.4,-0.8,1.3), 58),
 (77,  (3.2,-5.6,1.8),   (0,0,1.12),    (0.5,-0.7,1.0), 62),
 (111, (1.9,-4.0,0.85),  (0,0,0.40),    (0.2,-0.5,0.3), 64),
 (146, (1.45,-3.7,-0.05),(0,0,-0.70),   (0,-0.3,-0.9),  66),
 (180, (1.05,-3.35,-0.45),(0,0,-1.05),  (0,-0.42,-1.22),68),
]
for fr,loc,tgt,foc,lens in KEYS:
    co.location=loc
    co.rotation_quaternion=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y')
    co.keyframe_insert("location",frame=fr)
    co.keyframe_insert("rotation_quaternion",frame=fr)
    focus.location=foc; focus.keyframe_insert("location",frame=fr)
    cam.lens=lens; cam.keyframe_insert("lens",frame=fr)
sc.frame_start=1; sc.frame_end=180
sc.render.fps=30

# ---------- render ----------
import os
os.makedirs(OUT,exist_ok=True)
sc.render.resolution_x,sc.render.resolution_y=1080,1920
sc.render.resolution_percentage=PCT
sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=0.35
sc.view_settings.view_transform='AgX'
try: sc.view_settings.look='AgX - Medium High Contrast'
except Exception as e: print("look",e)
if ENGINE=="cycles":
    sc.render.engine='CYCLES'; cy=sc.cycles
    cy.samples=SAMPLES; cy.use_denoising=True
    cy.use_adaptive_sampling=True; cy.adaptive_threshold=0.02
    cy.max_bounces=6; cy.diffuse_bounces=3; cy.glossy_bounces=5
    cy.transmission_bounces=2; cy.volume_bounces=0
    cy.caustics_reflective=False; cy.caustics_refractive=False
    cy.device='CPU'; cy.use_light_tree=True
else:
    try: sc.render.engine='BLENDER_EEVEE_NEXT'
    except TypeError: sc.render.engine='BLENDER_EEVEE'
    ee=sc.eevee
    ee.taa_render_samples=max(16,SAMPLES)
    ee.use_raytracing=True
    
    try: ee.ray_tracing_options.resolution_scale='1'
    except Exception: pass
    ee.use_shadows=True; ee.shadow_ray_count=2; ee.shadow_step_count=6
    ee.use_volumetric_shadows=False
sc.render.filepath=os.path.join(OUT,"")
sc.render.image_settings.file_format='PNG'
sc.frame_start=START; sc.frame_end=END
print("OBJECTS",len(bpy.data.objects),"ENGINE",ENGINE,"FRAMES",START,END,"PCT",PCT,flush=True)
bpy.ops.render.render(animation=True)
print("RENDERED",OUT,START,END)
