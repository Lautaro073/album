"""3D pieces of the album pages: each one is rendered as a looping sheet of 6 x 6 frames.

blender -b --factory-startup -P blender/props.py -- public/props [--only tea] [--quick]
"""
import bpy, numpy as np, argparse, sys, time, tempfile
from math import pi, sin, cos, radians as rad
from mathutils import Vector
from pathlib import Path

# 6 columns and 36 frames are also in .page-prop (globals.css).
SIZE, FRAMES, COLUMNS, SEED, LIMIT = 200, 36, 6, 1729, 130000
TAU, UP = 2*pi, rad(13)
G, B, C, R, P, T, V, I, W, D, H = range(11)
COLORS = ['EBA842','88502C','FFF0C8','B62242','FF7E96','168E87',
          '54367F','292048','FFFFFF','391C26','FFC453']
M = []

def rgb(h):
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))

def materials():
    for i,h in enumerate(COLORS):
        m=bpy.data.materials.new(h)
        if not m.node_tree:
            m.use_nodes=True
        s=m.node_tree.nodes.get('Principled BSDF').inputs
        s['Base Color'].default_value=(*rgb(h),1)
        s['Metallic'].default_value=.82 if i in (G,B) else .04
        s['Roughness'].default_value=.25 if i in (G,R,T,P,D) else .39
        if i==H:
            s['Emission Color'].default_value=(1,.39,.06,1)
            s['Emission Strength'].default_value=1.6
        M.append(m)

def obj(parent=None,pos=(0,0,0),data=None,mat=None):
    o=bpy.data.objects.new('Part',data)
    sc.collection.objects.link(o)
    o.parent=parent
    o.location=pos
    if mat is not None:
        data.materials.append(M[mat])
    return o

def mesh(p,m,v,f,pos=(0,0,0),bevel=0,smooth=False):
    d=bpy.data.meshes.new('Form')
    d.from_pydata(v,[],f)
    d.update()
    o=obj(p,pos,d,m)
    if smooth:
        for face in d.polygons:
            face.use_smooth=len(face.vertices)<=4
    if bevel:
        b=o.modifiers.new('Edge','BEVEL')
        b.width=bevel
        b.segments=3
        b.harden_normals=True
    return o

def cut(p,m,pos,outline,depth,b=.02):
    a=list(outline)
    if sum(x*a[i-1][1]-z*a[i-1][0] for i,(x,z) in enumerate(a))>0:
        a.reverse()
    n=len(a)
    v=[(x,y,z) for y in (-depth/2,depth/2) for x,z in a]
    f=[list(range(n)),list(range(n,2*n))[::-1]]
    f+=[(i-1 if i else n-1,n+(i-1)%n,n+i,i) for i in range(n)]
    return mesh(p,m,v,f,pos,b)

def box(p,m,pos,dims,b=.03):
    x,y,z=dims
    return cut(
        p,m,pos,
        [(i*x/2,j*z/2) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))],
        y,b
    )

def loft(p,m,rows,pos=(0,0,0),loop=True,caps=True):
    n=len(rows[0])
    v=[a for row in rows for a in row]
    f=[]
    for j in range(len(rows)-1):
        for i in range(n if loop else n-1):
            a=j*n+i
            b=j*n+(i+1)%n
            f.append((a,b,b+n,a+n))
    if caps:
        f+=[list(range(n))[::-1],list(range(len(v)-n,len(v)))]
    return mesh(p,m,v,f,pos,smooth=True)

def lathe(p,m,pos,profile,n=48):
    return loft(
        p,m,
        [[(r*cos(t),r*sin(t),z) for t in np.arange(n)*TAU/n]
         for r,z in profile],
        pos
    )

def disk(p,m,pos,r,h,b=.018,front=False):
    b=min(b,h*.45,r*.4)
    o=lathe(p,m,pos,[
        (r-b,-h/2),(r,b-h/2),(r,h/2-b),(r-b,h/2)
    ])
    if front:
        o.rotation_euler.x=pi/2
    return o

def orb(p,m,pos,r):
    o=lathe(
        p,m,pos,
        [(max(.001,cos(t)),sin(t)) for t in np.linspace(-pi/2,pi/2,17)],
        28
    )
    o.scale=(r,r,r) if np.isscalar(r) else r
    return o

def line(p,m,pts,r,closed=False):
    d=bpy.data.curves.new('Wire','CURVE')
    d.dimensions='3D'
    d.bevel_depth=r
    d.bevel_resolution=3
    d.use_fill_caps=True
    s=d.splines.new('POLY')
    s.points.add(len(pts)-1)
    for a,b in zip(s.points,pts):
        a.co=(*b,1)
    s.use_cyclic_u=closed
    return obj(p,data=d,mat=m)

def ring(p,m,pos,r,w,front=False):
    x,y,z=pos
    a=[
        (x+r*cos(t),y,z+r*sin(t))
        if front else (x+r*cos(t),y+r*sin(t),z)
        for t in np.arange(56)*TAU/56
    ]
    return line(p,m,a,w,True)

def heart(p,m,pos,r):
    a=[
        (r*sin(t)**3,r*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)+2.5)/16)
        for t in np.arange(40)*TAU/40
    ]
    return cut(p,m,pos,a,.43*r,.1*r)

def star(p,m,pos,r):
    a=[
        (
            r*(1 if i%2==0 else .5)*sin(i*pi/5),
            r*(1 if i%2==0 else .5)*cos(i*pi/5)
        )
        for i in range(10)
    ]
    return cut(p,m,pos,a,r*.32,r*.065)

# 01. VAULT — llave encantada.
def vault():
    o=obj()
    ring(o,G,(0,0,.52),.397,.078,True)
    ring(o,B,(0,.018,.52),.321,.033,True)
    heart(o,R,(0,-.04,.515),.303)
    orb(o,P,(-.134,-.115,.631),(.058,.022,.038))
    lathe(o,G,(0,0,0),[
        (.07,-1.02),(.109,-.975),(.109,-.88),
        (.081,-.846),(.081,-.1),(.14,-.065),
        (.14,.03),(.096,.069),(.096,.16)
    ])
    for z in (-.86,-.14,.073):
        ring(o,G,(0,0,z),.107,.03)
    cut(o,G,(0,0,0),[
        (.04,-.83),(.423,-.83),(.423,-.68),(.29,-.68),
        (.29,-.57),(.425,-.57),(.425,-.418),(.04,-.418)
    ],.14,.025)
    def pose(t):
        o.location.z=.066*sin(t)
        o.rotation_euler=(.06*cos(t),-.65+.12*sin(t),.51*sin(t+.4))
    return pose

# 02. TEA — porcelana y corazones flotantes.
def tea():
    o=obj()
    lathe(o,T,(0,0,0),[
        (.29,-.45),(.43,-.405),(.76,-.34),(.79,-.28),
        (.75,-.265),(.48,-.32),(.3,-.328)
    ])
    ring(o,G,(0,0,-.283),.766,.024)
    lathe(o,C,(0,0,0),[
        (.21,-.33),(.255,-.29),(.26,-.22),(.395,-.156),
        (.52,.014),(.583,.301),(.56,.345),(.516,.306),
        (.49,.17),(.15,-.18)
    ])
    disk(o,D,(0,0,.271),.533,.04)
    ring(o,G,(0,0,.333),.561,.032)
    ring(o,G,(0,0,-.234),.245,.022)
    line(
        o,T,
        [(.58+.245*cos(t),0,.089+.189*sin(t))
         for t in np.linspace(-2.27,1.95,32)],
        .068
    )
    heart(o,R,(0,-.537,.071),.16).rotation_euler.x=-.28
    hearts=[
        heart(o,m,(0,0,0),r)
        for m,r in ((R,.144),(P,.103))
    ]
    def pose(t):
        o.rotation_euler.z=-.19+.14*sin(t)
        for i,h in enumerate(hearts):
            a=t+i*pi
            h.location=(-.135+.28*i+.047*sin(a),0,.67+.126*sin(a))
            h.rotation_euler.y=.25*cos(a)
            h.scale=(.93+.16*cos(a),)*3
    return pose

# 03. TALES — libro que pasa sus páginas.
def tales():
    o=obj()
    o.rotation_euler.x=rad(27)
    for s in (-1,1):
        side=obj(o)
        side.rotation_euler.y=-s*.19
        box(side,T,(s*.52,0,-.11),(1.07,1.36,.155),.052)
        box(side,C,(s*.51,0,.03),(.988,1.24,.193),.045)
        for z in (-.01,.054):
            box(side,B,(s*.54,-.62,z),(.88,.009,.012),.003)
        for j in range(5):
            box(
                side,B,
                (s*.5,.36-j*.142,.133),
                (.62 if j!=4 else .42,.033,.011),
                .004
            )
        box(side,G,(s*.923,-.635,-.115),(.228,.116,.17),.027)
    disk(o,B,(0,0,-.067),.143,1.368,.03,True)
    cut(o,R,(0,-.698,0),[
        (-.095,.06),(.095,.06),(.095,-.44),
        (0,-.366),(-.095,-.44)
    ],.036,.009)
    page=obj(o,(0,0,.137))
    box(page,W,(.475,0,0),(.945,1.176,.032),.012)
    for s in (-1,1):
        h=heart(page,R,(.495,0,s*.025),.231)
        h.rotation_euler.x=-pi/2
    def pose(t):
        page.rotation_euler.y=-pi/2+1.26*cos(t)
        o.location.z=.05*sin(t)
        o.rotation_euler.z=-.18+.12*sin(t)
    return pose

# 04. CANDY — espiral de confitería mágica.
def candy():
    o=obj()
    o.rotation_euler.y=-.39
    wheel=obj(o)
    disk(wheel,C,(0,0,0),.566,.34,.105,True)
    ring(wheel,R,(0,-.12,0),.506,.05,True)
    for j in range(6):
        rows=[]
        for r in np.linspace(.021,.493,22):
            a=j*TAU/6+2.82*r
            rows.append([
                (
                    r*cos(a+u),
                    -.177-.014*sin(pi*u/.57),
                    r*sin(a+u)
                )
                for u in np.linspace(0,.57,6)
            ])
        loft(wheel,P if j==0 else R,rows,loop=False,caps=False)
    for s in (-1,1):
        tail=obj(o,(s*.49,0,0))
        tail.rotation_euler.y=s*pi/2
        rows=[]
        for z,r in (
            (0,.13),(.119,.098),(.19,.178),(.38,.31),(.51,.354)
        ):
            row=[]
            for a in np.arange(40)*TAU/40:
                w=r*(1+.145*cos(5*a))
                row.append((
                    w*cos(a+z*2),
                    w*sin(a+z*2),
                    z+.032*sin(5*a)*z/.51
                ))
            rows.append(row)
        loft(tail,T,rows)
        disk(tail,G,(0,0,.128),.158,.094)
    def pose(t):
        wheel.rotation_euler.y=-t
        o.rotation_euler.y=-.39+.132*cos(t)
        o.rotation_euler.z=.15*sin(t)
        o.location.z=.049*sin(2*t)
    return pose

# 05. TIME — reloj de bolsillo que retrocede.
def timepiece():
    o=obj()
    ring(o,G,(0,0,.978),.194,.048,True)
    disk(o,B,(0,0,.776),.102,.19)
    disk(o,G,(0,0,.897),.158,.117)
    disk(o,B,(0,0,0),.81,.309,.09,True)
    disk(o,G,(0,-.075,0),.781,.242,.082,True)
    disk(o,C,(0,-.196,0),.65,.055,.018,True)
    ring(o,G,(0,-.218,0),.676,.062,True)
    for j in range(12):
        a=j*pi/6
        mark=box(
            o,I,
            (.557*sin(a),-.233,.557*cos(a)),
            (.055,.027,.143 if j%3==0 else .09),
            .01
        )
        mark.rotation_euler.y=a
    for s in (-1,1):
        orb(o,G,(s*.796,0,0),.061)
    hands=[]
    for j,(m,l) in enumerate(((I,.37),(R,.513))):
        arm=obj(o,(0,-.269-.045*j,0))
        cut(arm,m,(0,0,0),[
            (-.036,-.115),(.036,-.115),(.055,l*.75),
            (0,l),(-.055,l*.75)
        ],.027,.007)
        hands.append(arm)
    orb(o,G,(0,-.354,0),.084)
    def pose(t):
        o.rotation_euler=(.08,-.19+.14*cos(t),-.24+.17*sin(t))
        hands[0].rotation_euler.y=-1.04+.21*sin(t)
        hands[1].rotation_euler.y=1.13-t
    return pose

# 06. SNOW — casita de invierno.
def snow():
    o=obj()
    o.rotation_euler.z=-.32
    disk(o,T,(0,0,-.56),.807,.18,.06)
    disk(o,W,(0,0,-.451),.831,.115,.049)
    cut(o,R,(0,0,0),[
        (-.509,-.42),(.509,-.42),(.509,.16),
        (0,.677),(-.509,.16)
    ],.793,.035)
    box(o,B,(.328,.115,.58),(.19,.249,.567))
    box(o,W,(.328,.115,.87),(.24,.297,.119))
    for s in (-1,1):
        roof=obj(o,(0,0,.696))
        roof.rotation_euler.y=s*.766
        for m,z,d in ((I,0,.156),(W,.105,.121)):
            box(roof,m,(s*.464,0,z),(.998,1.058,d),.049)
    box(o,T,(0,-.427,-.174),(.288,.091,.48),.037)
    orb(o,G,(.081,-.492,-.168),.033)
    heart(o,H,(0,-.418,.251),.119)
    for x in (-.344,.344):
        box(o,I,(x,-.412,-.071),(.237,.076,.272),.021)
        box(o,H,(x,-.448,-.071),(.187,.035,.225),.009)
        box(o,B,(x,-.474,-.071),(.023,.027,.212),.005)
        box(o,W,(x,-.473,-.217),(.26,.096,.055),.018)
    flakes=[orb(o,W,(0,0,0),.042) for _ in range(9)]
    def pose(t):
        o.rotation_euler.z=-.32+.093*sin(t)
        for j,f in enumerate(flakes):
            a=(t/TAU+j*.381966)%1
            f.location=(
                -.81+1.62*((j*5)%9)/8+.057*sin(TAU*a+j),
                -.67,
                .99-1.52*a
            )
            f.scale=(.042*sin(pi*a)**.7,)*3
    return pose

# 07. WALTZ — gramófono encantado.
def waltz():
    o=obj()
    o.rotation_euler.z=-.24
    box(o,D,(0,0,-.519),(1.36,.978,.42),.07)
    box(o,R,(0,0,-.485),(1.254,1.01,.257),.035)
    for z in (-.69,-.297):
        box(o,G,(0,0,z),(1.391,1.048,.075),.024)
    for x in (-.526,.526):
        orb(o,B,(x,-.355,-.758),(.115,.1,.095))
    heart(o,G,(0,-.532,-.474),.107)
    record=obj(o,(-.092,-.056,-.215))
    disk(record,I,(0,0,0),.423,.079)
    disk(record,R,(0,0,.042),.164,.024)
    orb(record,C,(.108,0,.063),.033)
    orb(o,G,(-.092,-.056,-.14),.052)
    line(o,B,[
        (.493,.24,-.26),
        (.493,.24,.099),
        (.367,.21,.265),
        (.204,.172,.31)
    ],.083)
    horn=obj(o,(.234,.188,.252))
    horn.rotation_euler=Vector(
        (-.65,-.69,.51)
    ).to_track_quat('Z','Y').to_euler()
    def edge(a,z,r):
        w=r*(1+.045*cos(10*a))
        return (w*cos(a),w*sin(a),z+.022*cos(10*a)*r)
    ang=np.arange(60)*TAU/60
    rows=[
        [edge(a,z,r) for a in ang]
        for z,r in (
            (0,.094),(.219,.131),(.414,.263),
            (.527,.407),(.601,.553),(.63,.565),
            (.63,.52),(.544,.36),(.414,.207),(.219,.071)
        )
    ]
    loft(horn,G,rows,caps=False)
    line(horn,G,rows[5],.032,True)
    disk(horn,D,(0,0,.239),.082,.028)
    notes=[]
    for j in range(2):
        n=obj(o)
        orb(n,T if j else R,(0,0,0),(.108,.053,.079))
        line(n,T if j else R,[
            (.073,0,0),(.073,0,.299),(.208,0,.229)
        ],.032)
        notes.append(n)
    def pose(t):
        record.rotation_euler.z=t
        for i,n in enumerate(notes):
            a=(t/TAU+i*.5)%1
            n.location=(-.46-.46*a,-.635,.572+.514*a)
            n.scale=(sin(pi*a)**.65,)*3
            n.rotation_euler.y=-.19+.25*sin(TAU*a)
    return pose

# 08. HAT — sombrero de hechicería.
def hat():
    o=obj()
    rings=[]
    for r,z,x in (
        (.982,-.37,0),
        (1,-.303,0),
        (.933,-.246,0),
        (.609,-.179,0),
        (.552,-.13,0),
        (.47,.176,.024),
        (.35,.484,.08),
        (.24,.739,.193),
        (.158,.867,.357),
        (.098,.878,.551),
        (.013,.735,.797)
    ):
        rings.append([
            (
                x+r*cos(a),
                .87*r*sin(a),
                z+.088*r*r*sin(2*a+.74)
            )
            for a in np.arange(56)*TAU/56
        ])
    loft(o,V,rings)
    band=lathe(o,R,(0,0,0),[
        (.581,-.127),(.588,-.101),(.526,.114),(.515,.135)
    ])
    band.scale.y=.91
    for z,r in ((-.113,.582),(.124,.52)):
        ring(o,G,(0,0,z),r,.021).scale.y=.91
    box(o,G,(0,-.521,.002),(.37,.09,.288),.043)
    box(o,I,(0,-.569,.002),(.251,.033,.17),.018)
    box(o,G,(.057,-.604,.002),(.185,.04,.049),.013)
    star(o,G,(.005,-.327,.433),.124)
    sparks=[star(o,H,(0,0,0),r) for r in (.103,.077,.115)]
    def pose(t):
        o.rotation_euler=(.056,-.148+.133*sin(t),.216*cos(t))
        o.location.z=.079*sin(t+.73)
        for j,k in enumerate(sparks):
            a=t+j*TAU/3
            k.location=(
                -.638+.12*j+.06*sin(a),
                -.11,
                .192+.266*j+.055*cos(a)
            )
            k.scale=(.71+.29*sin(a),)*3
            k.rotation_euler.y=a
    return pose

MODELS=dict(
    vault=vault,
    tea=tea,
    tales=tales,
    candy=candy,
    time=timepiece,
    snow=snow,
    waltz=waltz,
    hat=hat
)

def device():
    opt=bpy.context.preferences.addons.get('cycles')
    if opt:
        pref=opt.preferences
        for backend in ('OPTIX','CUDA','HIP','METAL','ONEAPI'):
            try:
                pref.compute_device_type=backend
                pref.refresh_devices()
                if not any(d.type==backend for d in pref.devices):
                    continue
                for d in pref.devices:
                    d.use=d.type==backend
                sc.cycles.device='GPU'
                return backend
            except (TypeError,RuntimeError,AttributeError):
                continue
    sc.cycles.device='CPU'
    return 'CPU'

def studio():
    sc.render.engine='CYCLES'
    sc.cycles.samples=12 if args.quick else 48
    sc.cycles.use_denoising=True
    sc.cycles.use_adaptive_sampling=False
    sc.cycles.seed=SEED
    sc.cycles.max_bounces=3
    sc.cycles.diffuse_bounces=1
    sc.cycles.glossy_bounces=2
    sc.render.use_persistent_data=False
    sc.render.film_transparent=True
    sc.render.resolution_x=SIZE
    sc.render.resolution_y=SIZE
    sc.render.resolution_percentage=100
    sc.view_settings.view_transform='Standard'
    sc.world=bpy.data.worlds.new('Pearl')
    if not sc.world.node_tree:
        sc.world.use_nodes=True
    bg=sc.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.84,.88,1,1)
    bg.inputs[1].default_value=.52
    for pos,w,r,c in [
        ((-3,-4,5),380,3.5,(1,.818,.652)),
        ((4,-2,2),185,3,(.85,.932,1)),
        ((1,3,4),380,2.6,(1,.83,.58))
    ]:
        d=bpy.data.lights.new('Box','AREA')
        d.energy,d.size,d.color=w,r,c
        light=obj(pos=pos,data=d)
        light.rotation_euler=(
            -Vector(pos)
        ).to_track_quat('-Z','Y').to_euler()
    cam=sc.camera=obj(data=bpy.data.cameras.new('Ortho'))
    cam.data.type='ORTHO'
    cam.rotation_euler.x=pi/2-UP
    print('Cycles',device(),flush=True)

def frame_all(pose,parts):
    # Medir los vértices evaluados incluyendo curvas y biseles.
    # La cámara permanece fija durante todo el ciclo.
    lo=np.full(2,np.inf)
    hi=-lo
    view=np.array([[1,0,0],[0,sin(UP),cos(UP)]])
    dg=bpy.context.evaluated_depsgraph_get()
    clouds=[]
    for o in parts:
        if o.type not in ('MESH','CURVE'):
            continue
        e=o.evaluated_get(dg)
        m=e.to_mesh()
        points=np.empty((len(m.vertices),3),'f')
        m.vertices.foreach_get('co',points.ravel())
        e.to_mesh_clear()
        clouds.append((o,points))
    for i in range(FRAMES):
        pose(TAU*i/FRAMES)
        bpy.context.view_layer.update()
        for o,points in clouds:
            a=view@np.array(o.matrix_world)[:3,:]
            xy=points@a[:,:3].T+a[:,3]
            lo=np.minimum(lo,xy.min(0))
            hi=np.maximum(hi,xy.max(0))
    sc.camera.location=(
        view.T@((lo+hi)/2)
        +np.array([0,-cos(UP),sin(UP)])*8
    )
    sc.camera.data.ortho_scale=float(max(hi-lo)/.88)

def soft(a):
    # Alternativa bilateral para builds sin OpenImageDenoise.
    c=a[:,:,:3]
    total=c.copy()
    weight=np.ones_like(a[:,:,3:])
    for i,j in (
        (0,1),(1,0),(0,-1),(-1,0),
        (1,1),(1,-1),(-1,1),(-1,-1)
    ):
        b=np.roll(a,(i,j),(0,1))
        w=b[:,:,3:]*np.exp(
            -np.sum((c-b[:,:,:3])**2,axis=2,keepdims=True)*26
        )
        total+=w*b[:,:,:3]
        weight+=w
    c[:]=total/weight

def render(path):
    fmt=sc.render.image_settings
    fmt.file_format='PNG'
    fmt.color_mode='RGBA'
    fmt.color_depth='8'
    fmt.compression=0
    sc.render.filepath=str(path)
    while True:
        try:
            bpy.ops.render.render(write_still=True)
            break
        except RuntimeError as e:
            msg=str(e).lower()
            if sc.cycles.use_denoising and (
                'denois' in msg or 'oidn' in msg
            ):
                sc.render.use_persistent_data=False
                sc.cycles.use_denoising=False
                print('Denoise NumPy',flush=True)
            elif sc.cycles.device=='GPU':
                sc.cycles.device='CPU'
                print('Fallback CPU',flush=True)
            else:
                raise
    im=bpy.data.images.load(str(path),check_existing=False)
    a=np.empty((SIZE,SIZE,4),'f')
    im.pixels.foreach_get(a.ravel())
    bpy.data.images.remove(im)
    if a[:,:,3].max()<.5:
        raise RuntimeError('Cuadro vacío')
    if not sc.cycles.use_denoising:
        soft(a)
    return a

def webp(frames,path):
    # La imagen de Blender empieza por la fila de abajo.
    rows=[np.concatenate(frames[i:i+COLUMNS],axis=1) for i in range(0,len(frames),COLUMNS)]
    a=np.concatenate(rows[::-1],axis=0)
    im=bpy.data.images.new(
        'Sheet',a.shape[1],a.shape[0],
        alpha=True,float_buffer=False
    )
    fmt=sc.render.image_settings
    fmt.file_format='WEBP'
    fmt.color_mode='RGBA'
    try:
        for levels in (63,15,3):
            a[:,:,3]=np.round(a[:,:,3]*levels)/levels
            a[a[:,:,3]==0,:3]=0
            im.pixels.foreach_set(a.ravel())
            im.update()
            for quality in (90,82,74,65,54,40,26,14):
                fmt.quality=quality
                im.save_render(str(path),scene=sc)
                size=path.stat().st_size
                if size<LIMIT:
                    return size,quality
        raise RuntimeError(f'Supera {LIMIT/1000:.0f} KB: '+path.name)
    finally:
        bpy.data.images.remove(im)

def build(name,tmp):
    start=time.perf_counter()
    before=set(sc.objects)
    pose=MODELS[name]()
    parts=[o for o in sc.objects if o not in before]
    frame_all(pose,parts)
    count=4 if args.quick else FRAMES
    frames=[]
    # Muestreo periódico sin duplicar el primer cuadro al final.
    for i in range(count):
        pose(TAU*i/count)
        bpy.context.view_layer.update()
        frames.append(render(tmp))
    size,quality=webp(frames,args.out/(name+'.webp'))
    for o in parts:
        bpy.data.objects.remove(o,do_unlink=True)
    return (
        f'{name:8} {count:2} cuadros | '
        f'{size/1000:6.2f} KB, calidad {quality} | '
        f'{time.perf_counter()-start:6.2f} s'
    )

def main():
    global sc,args
    start=time.perf_counter()
    p=argparse.ArgumentParser()
    p.add_argument('out',type=Path)
    p.add_argument('--only',choices=MODELS)
    p.add_argument('--quick',action='store_true')
    args=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    args.out=args.out.resolve()
    args.out.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    studio()
    materials()
    with tempfile.TemporaryDirectory() as tmp:
        reports=[
            build(n,Path(tmp)/'frame.png')
            for n in ([args.only] if args.only else MODELS)
        ]
    print('\n'+'\n'.join(reports))
    print(f'Total {time.perf_counter()-start:.2f} s',flush=True)

if __name__=='__main__':
    try:
        main()
    except Exception:
        import traceback
        traceback.print_exc()
        sys.exit(1)
