import bpy, numpy as np, sys, argparse, gzip, json, struct
from math import pi, sin, cos, radians
from mathutils import Vector
from pathlib import Path

# ============================================================
# PARÁMETROS
# ============================================================

SEED, FPS, END, N = 728, 30, 78, 46
W,H,T,D = 2.4,3.2,.46,.07
X,Z,Y = W/2,H/2,T/2
L,B = -1.115,Y-D/2
A = radians(-3)

rng = np.random.default_rng(SEED)

p = argparse.ArgumentParser()
p.add_argument('--out',default='album.glb')
p.add_argument('--preview')
args = p.parse_args(sys.argv[sys.argv.index('--')+1:])

out = Path(args.out).resolve()
out.parent.mkdir(parents=True,exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

sc = bpy.context.scene
sc.frame_start,sc.frame_end,sc.render.fps = 0,END,FPS
sc.unit_settings.system='METRIC'
sc.unit_settings.scale_length=.1

M,O,P = {},{},{}

leaves = ['Leaf_%02d'%i for i in range(1,6)]

required = """AlbumRoot BackCover CornerBackTR CornerBackBR SpineHinge Spine
FrontCoverHinge FrontCover Stitching CornerTR CornerBR CoverFoil CoverPolaroid
CoverPhoto WashiTape FrontEndpaper PageBlock StrapHinge Strap HeartClasp
HeartLabel Ribbon""".split()+leaves


# ============================================================
# MATERIALES Y TEXTURAS
# ============================================================

def material(name,col,r=.5,metal=0,alpha=1):
    m=M[name]=bpy.data.materials.new(name)

    if not m.node_tree:
        m.use_nodes=True

    s=m.node_tree.nodes.get('Principled BSDF').inputs
    s['Base Color'].default_value=(*col,1)

    for k,v in zip(('Roughness','Metallic','Alpha'),(r,metal,alpha)):
        s[k].default_value=v

    if not alpha and hasattr(m,'surface_render_method'):
        m.surface_render_method='BLENDED'

    if hasattr(m,'use_backface_culling'):
        m.use_backface_culling=False


def texture(name,slot,data):
    h,w=data.shape[:2]

    im=bpy.data.images.new(name+'_'+slot,w,h,alpha=False)

    if slot!='Base Color':
        im.colorspace_settings.name='Non-Color'

    rgba=np.ones((h,w,4),'f')
    rgba[:,:,:3]=np.clip(data,0,1)

    im.pixels.foreach_set(rgba.ravel())
    im.update()
    im.pack()

    t=M[name].node_tree
    n=t.nodes.new('ShaderNodeTexImage')
    n.image=im

    if slot=='Normal':
        b=t.nodes.new('ShaderNodeNormalMap')
        b.inputs['Strength'].default_value=.65
        t.links.new(n.outputs[0],b.inputs[1])
        n=b

    if slot=='Roughness':
        b=t.nodes.new('ShaderNodeSeparateColor')
        t.links.new(n.outputs[0],b.inputs[0])
        n=b

    t.links.new(
        n.outputs[int(slot=='Roughness')],
        t.nodes.get('Principled BSDF').inputs[slot]
    )


def palette():
    material('Leather',(.136,.008,.023))
    material('Gold',(.76,.415,.126),.34,.9)
    material('Paper',(1,1,1))
    material('Ivory',(.84,.68,.46),.79)
    material('Thread',(.91,.72,.46),.72)
    material('Enamel',(.29,.005,.019),.19,.22)
    material('Satin',(.54,.052,.096),.32,.25)

    for k in ('Guard','Washi','Photo'):
        material(k,(1,1,1),.71)

    for k in ('Label','Foil'):
        material(k,(1,.62,.22),.31,.7,0)

    v,u=np.mgrid[:256,:256]/256
    g=rng.normal(size=u.shape)

    # Grano de cuero periódico.
    a=g.copy()

    for _ in range(4):
        a=sum(
            np.roll(a,i,j)
            for i in (-1,0,1)
            for j in (0,1)
        )/6+a/3

    a=np.tanh(3*a)+.11*g

    dy,dx=[
        np.roll(a,1,j)-np.roll(a,-1,j)
        for j in (0,1)
    ]

    n=np.dstack((dx,dy,np.full_like(dx,3.1)))

    texture(
        'Leather','Normal',
        .5+.5*n/np.linalg.norm(n,axis=2,keepdims=True)
    )

    texture(
        'Leather','Roughness',
        np.dstack((u*0+1,.495-.057*a,u*0))
    )

    # Variación microscópica del metal envejecido.
    stain=.045*np.sin(24*pi*u+3*np.cos(6*pi*v))+.042*g+.036*a

    texture(
        'Gold','Roughness',
        np.dstack((u*0+1,.36+stain,u*0+1))
    )

    # Papel crema.
    texture(
        'Paper','Base Color',
        [.978,.943,.88]+.014*g[:,:,None]
    )

    # Guarda con corazones pequeños alternados.
    x=((u+.5*np.floor(2*v))%1-.5)*4.8
    z=((2*v)%1-.48)*4

    heart=(x*x+z*z-1)**3<x*x*z**3

    texture(
        'Guard','Base Color',
        np.where(
            heart[:,:,None],
            [.787,.38,.4],
            [.98,.81,.747]
        )+.012*g[:,:,None]
    )

    # Cinta washi.
    texture(
        'Washi','Base Color',
        np.where(
            ((4*u-v)%1<.47)[:,:,None],
            [.86,.425,.36],
            [1,.837,.646]
        )+.023*g[:,:,None]
    )

    # Paisaje de muestra reemplazable desde Three.js.
    c=np.stack((1-.42*v,.78-.23*v,.52+.13*v),2)

    c[(u-.65)**2+(v-.66)**2<.008]=[1,.96,.79]

    for i,col in enumerate([
        [.75,.49,.44],
        [.51,.32,.36],
        [.26,.19,.26]
    ]):
        h=.49-.135*i+.09*np.sin(7*u+i*2)+.027*np.sin(38*u+i)
        c[v<h+.008*g]=col

    texture('Photo','Base Color',c+.02*g[:,:,None])


# ============================================================
# CONSTRUCCIÓN DE OBJETOS Y MALLAS
# ============================================================

def node(name,parent=None,pos=(0,0,0),data=None):
    o=O[name]=bpy.data.objects.new(name,data)
    sc.collection.objects.link(o)

    P[name]=Vector(pos)

    if parent:
        o.parent=O[parent]

    o.location=P[name]-P.get(parent,Vector((0,0,0)))

    return o


class Mesh:
    def __init__(self):
        self.v,self.f,self.uv,self.m=[],[],[],[]

    def row(self,pts,uv=None):
        i=len(self.v)
        self.v.extend(pts)

        self.uv.extend(
            uv if uv is not None else
            [(x*1.65+y*1.4,z*1.65+y*.6) for x,y,z in pts]
        )

        return list(range(i,len(self.v)))

    def face(self,ids,m):
        self.f.append(ids)
        self.m.append(m)

    def bridge(self,a,b,m,loop=True):
        for j in range(0 if loop else 1,len(a)):
            self.face([a[j-1],a[j],b[j],b[j-1]],m)

    def rings(self,rows,m,cap=True):
        prev=None

        for pts in rows:
            r=self.row(pts)

            if prev is not None:
                self.bridge(prev,r,m)
            elif cap:
                self.face(r[::-1],m)

            prev=r

        if cap:
            self.face(prev,m)

    def finish(
        self,
        name,
        parent='AlbumRoot',
        pos=(0,0,0),
        smooth=True
    ):
        d=bpy.data.meshes.new(name)

        d.from_pydata(
            (np.array(self.v)-pos).tolist(),
            [],
            self.f
        )

        mats=list(dict.fromkeys(self.m))

        for k in mats:
            d.materials.append(M[k])

        for f,k in zip(d.polygons,self.m):
            f.material_index=mats.index(k)
            f.use_smooth=smooth and len(f.vertices)<=4

        layer=d.uv_layers.new()

        for l in d.loops:
            layer.data[l.index].uv=self.uv[l.vertex_index]

        d.update()

        return node(name,parent,pos,d)


def rect(l,r,h,b=.08,z=0,n=5):
    return [
        (x+b*cos(t),z+y+b*sin(t))
        for i,(x,y) in enumerate((
            (r-b,h-b),
            (l+b,h-b),
            (l+b,b-h),
            (r-b,b-h)
        ))
        for t in np.linspace(i*pi/2,(i+1)*pi/2,n+1)
    ]


def slab(q,l,r,h,y,d,m,b=.06,z=0,n=3):
    e=min(.009,d*.29,b*.45)

    q.rings([
        [
            (x,t,w)
            for x,w in rect(l+s,r-s,h-s,b-s,z,n)
        ]
        for s,t in (
            (e,y+d/2),
            (0,y+d/2-e),
            (0,y-d/2+e),
            (e,y-d/2)
        )
    ],m)


def tube(q,points,r,m,k=6,loop=False):
    a=np.array(points)
    rows=[]

    for i,c in enumerate(a):
        t=(
            a[(i+1)%len(a) if loop else min(i+1,len(a)-1)]
            -a[i-1 if i or loop else 0]
        )

        t=t/np.linalg.norm(t)

        u=np.cross(
            t,
            [0,1,0] if abs(t[1])<.8 else [0,0,1]
        )

        u/=np.linalg.norm(u)
        v=np.cross(t,u)

        rows.append([
            c+r*(u*cos(j*2*pi/k)+v*sin(j*2*pi/k))
            for j in range(k)
        ])

    if loop:
        ids=[q.row(row) for row in rows]

        for i,row in enumerate(ids):
            q.bridge(ids[i-1],row,m)
    else:
        q.rings(rows,m)


def grid(q,fn,m,n=1,k=1,scale=(1,1)):
    for j in range(k+1):
        uv=[(i/n,j/k) for i in range(n+1)]

        row=q.row(
            [fn(u,v) for u,v in uv],
            [(u*scale[0],v*scale[1]) for u,v in uv]
        )

        if j:
            q.bridge(prev,row,m,False)

        prev=row


def panel(name,parent,m,fn,n=1,k=1,scale=(1,1),pos=(0,0,0)):
    q=Mesh()
    grid(q,fn,m,n,k,scale)

    return q.finish(name,parent,pos)


F='FrontCoverHinge'
S='StrapHinge'


# ============================================================
# TAPAS
# ============================================================

def covers():
    q=Mesh()

    slab(q,L,X,Z,B,D,'Leather',.09,n=7)

    q.finish('BackCover')

    q=Mesh()

    # Perfil transversal de la tapa acolchada.
    # Incluye canto, bisel, ranura y superficie central.
    profile=[
        (.025,-.16),
        (.009,-.165),
        (0,-.181),
        (0,-.201),
        (.008,-.215),
        (.026,-.223),
        (.049,-.225),
        (.062,-.218),
        (.075,-.219),
        (.09,-.226),
        (.123,-.23)
    ]

    rows=[]

    for s,y in profile:
        ring=rect(
            L+.54*s,
            X-s,
            Z-s,
            .09-.48*s,
            n=8
        )

        # Columnas adicionales para la canaleta de bisagra.
        for x in [-.976,-.962,-.945,-.925,-.907,-.89]:
            for sign in (1,-1):
                ring.append((x,sign*(Z-s)))

        ring.sort(key=lambda a:np.arctan2(a[1],a[0]))

        rows.append([
            (
                x,
                y+(
                    max(0,1-abs(x+.936)/.043)*.019
                    if y<-.20 else 0
                ),
                z
            )
            for x,z in ring
        ])

    q.rings(rows,'Leather',False)

    size=len(rows[0])

    q.face(list(range(size))[::-1],'Leather')

    # Rellenar el centro conservando el relieve de la canaleta.
    r=rows[-1]

    top=sorted(
        [
            i for i,a in enumerate(r)
            if abs(a[2]-(Z-.123))<1e-6
        ],
        key=lambda i:r[i][0]
    )

    bottom=[
        min(
            range(size),
            key=lambda j:(
                abs(r[j][0]-r[i][0])
                +abs(r[j][2]+r[i][2])
            )
        )
        for i in top
    ]

    base=len(q.v)-size

    q.bridge(
        [base+i for i in bottom],
        [base+i for i in top],
        'Leather',
        False
    )

    for i,j in (
        (top[0],bottom[0]),
        (bottom[-1],top[-1])
    ):
        q.face(
            [
                base+k%size
                for k in range(i,j+1 if j>i else j+1+size)
            ],
            'Leather'
        )

    q.finish('FrontCover',F)


# ============================================================
# COSTURAS
# ============================================================

def stitches():
    q=Mesh()

    a=np.array(
        rect(L+.036,X-.066,Z-.066,.057,n=10)
    )

    a=np.vstack((a,a[0]))

    s=np.r_[
        0,
        np.cumsum(
            np.linalg.norm(np.diff(a,axis=0),axis=1)
        )
    ]

    def pt(t,h):
        x,z=[np.interp(t,s,c) for c in a.T]

        return (
            x,
            -.219-h+.018*max(0,1-abs(x+.936)/.043),
            z
        )

    for t in np.arange(0,s[-1]-.04,.059):
        tube(
            q,
            [
                pt(t,0),
                pt(t+.021,.006),
                pt(t+.042,0)
            ],
            .0044,
            'Thread',
            5
        )

    q.finish('Stitching',F)


# ============================================================
# LOMO CURVO
# ============================================================

def spine():
    q=Mesh()
    R=.028
    for name in ('FrontCover','BackCover','Stitching'):
        for v in O[name].data.vertices:
            x=v.co.x-L
            if x<.105:
                v.co.x+=(R+.00006)*(1-x/.105)
    def arc(z,side):
        return [
            (L+R*cos(t),side*(B+R*sin(t)),z)
            for t in np.linspace(-pi/2,pi,25)
        ]
    def bow(z,r):
        return [
            (L-R-(r-R)*cos(t)**2,B*sin(t),z)
            for t in np.linspace(pi/2,-pi/2,29)
        ]
    def flap(z,side):
        w=.044
        return [
            (L+x,side*y,z) for x,y in (
                (.012,.154),
                (w-.005,.154),
                (w,.149),
                (w,.144),
                (.014,.129),
                (.003,.12)
            )
        ]
    profile=[
        (s*z,r) for s in (-1,1)
        for z,r in ((Z,.051),(Z-.017,.066),(1.54,.066))
    ]
    for h in (-1.12,0,1.12):
        for dz,r in [
            (-.065,.066),(-.052,.067),(-.036,.081),
            (-.018,.085),(.018,.085),(.036,.081),
            (.052,.067),(.065,.066)
        ]:
            profile.append((h+dz,r))
        for dz in (-.106,-.083,.083,.106):
            q.bridge(
                q.row(bow(h+dz-.005,.068)),
                q.row(bow(h+dz+.005,.068)),
                'Gold',False
            )
    q.rings([
        arc(z,1)+bow(z,r)[1:-1]+arc(z,-1)[::-1]
        +flap(z,-1)+flap(z,1)[::-1]
        for z,r in sorted(profile)
    ],'Leather')
    # Relieve dorado adaptado a la sección real del lomo.
    arc_pts=bow(0,.066)[::-1]
    ys=[p[1] for p in arc_pts]
    xs=[p[0] for p in arc_pts]
    r=.059
    z0=.56-r/2
    def skin(y,z,h):
        return (np.interp(y,ys,xs)-h,y,z0+z)
    def outline(circle,h):
        if circle:
            path=[
                (cos(t),sin(t))
                for t in np.arange(48)*pi/24
            ]
        else:
            tips=np.array([
                (0,2),
                (3**.5,-1),
                (-3**.5,-1)
            ])
            path=[
                tips[i-1]*(1-t)+tips[i]*t
                for i in range(3)
                for t in np.arange(16)/16
            ]
        rows=[
            q.row([
                skin(y*(r+w),z*(r+w),depth)
                for y,z in path
            ])
            for w,depth in (
                (-.005,-.001),
                (-.004,h-.001),
                (-.0028,h),
                (.0028,h),
                (.004,h-.001),
                (.005,-.001)
            )
        ]
        for i in range(1,len(rows)):
            if circle:
                q.bridge(rows[i-1],rows[i],'Gold')
            else:
                q.bridge(rows[i],rows[i-1],'Gold')
    outline(False,.005)
    outline(True,.004)
    tube(
        q,
        [skin(0,-r,.004),skin(0,2*r,.004)],
        .004,'Gold',8
    )
    q.finish('Spine','SpineHinge')


# ============================================================
# ESQUINEROS Y REMACHES
# ============================================================

def corners():
    for d in (1,-1):
        for side in (1,-1):
            q=Mesh()
            def pt(x,z,h):
                return X-x,d*(-Y-h),side*(Z-z)
            path=[
                (.007,.321),(.007,.087),(.014,.05),(.05,.014),
                (.087,.007),(.321,.007),(.323,.028),(.29,.06),
                (.23,.083),(.164,.164),(.083,.23),(.06,.29),
                (.028,.323)
            ]
            if d*side<0:
                path.reverse()
            def line(s,h):
                return [
                    pt(.11+(x-.11)*s,.11+(z-.11)*s,h)
                    for x,z in path
                ]
            # Filete grabado de mayor profundidad y doble bisel.
            q.rings([
                line(s,h) for s,h in [
                    (1,-.029),
                    (1,.003),
                    (.95,.01),
                    (.88,.011),
                    (.81,.012),
                    (.765,.004),
                    (.725,.004),
                    (.68,.012)
                ]
            ],'Gold')
            q.rings([
                [
                    pt(.102+r*cos(t),.102+r*sin(t)*side*d,h)
                    for t in np.arange(16)*pi/8
                ]
                for r,h in [
                    (.027,.011),
                    (.025,.016),
                    (.017,.023),
                    (.008,.026)
                ]
            ],'Gold')
            q.finish(
                'Corner'+('Back' if d<0 else '')
                +('TR' if side>0 else 'BR'),
                F if d>0 else 'AlbumRoot'
            )


# ============================================================
# FOIL, GUARDA, POLAROID Y WASHI
# ============================================================

def cover_art():
    panel(
        'CoverFoil',
        F,
        'Foil',
        lambda u,v:(
            .07+1.8*(u-.5),
            -.234,
            2.8*(v-.5)
        )
    )

    panel(
        'FrontEndpaper',
        F,
        'Guard',
        lambda u,v:(
            1.148-2.195*u,
            -.158,
            3.09*(v-.5)
        ),
        scale=(19,13)
    )

    # Transformación común de la polaroid y su fotografía.
    def pol(x,z,h=0):
        return (
            -.1+x*cos(A)-z*sin(A),
            -.243-.011*(x/.65)**2-.004*z*z-h,
            -.2+x*sin(A)+z*cos(A)
        )

    q=Mesh()

    def patch(l,r,b,t,h):
        grid(
            q,
            lambda u,v:pol(
                l+(r-l)*u,
                b+(t-b)*v,
                h
            ),
            'Paper',
            12,
            3
        )

    # Marco exterior 1.30 x 1.52.
    patch(-.65,.65,-.76,-.45,0)
    patch(-.65,.65,.65,.76,0)

    for x in (-.65,.55):
        patch(x,x+.1,-.45,.65,0)

    # Parte posterior y espesor del marco.
    patch(.65,-.65,-.76,.76,-.006)

    for x in (-.65,.65):
        grid(
            q,
            lambda u,v:pol(
                x,
                (v-.5)*1.52,
                (u-.5)*.006-.003
            ),
            'Paper'
        )

    for z in (-.76,.76):
        grid(
            q,
            lambda u,v:pol(1.3*u-.65,z,-.006*v),
            'Paper',
            12
        )

    q.finish('CoverPolaroid',F)

    # Foto cuadrada y UV completas.
    panel(
        'CoverPhoto',
        F,
        'Photo',
        lambda u,v:pol(
            1.1*u-.55,
            1.1*v-.45,
            -.0006
        ),
        12,
        5
    )

    def tape(u,v):
        x=.64*(u-.5)+(
            rng.uniform(-.018,.018)
            if u in (0,1) else 0
        )

        a,b,c=pol(
            x,
            .754+.185*(v-.5)+.084*x,
            .003
        )

        return (
            a,
            b+(.014+.011*(x/.65)**2)*ease(c,.57,.63),
            c
        )

    panel(
        'WashiTape',
        F,
        'Washi',
        tape,
        10,
        26,
        (2,1)
    )


# ============================================================
# BLOQUE DE PAPEL Y HOJAS ANIMABLES
# ============================================================

def pages():
    q=Mesh()

    step=.282/N

    for i in range(N):
        slab(
            q,
            -1.05,
            1.127+rng.uniform(-.009,.009),
            1.523+rng.uniform(-.005,.005),
            .157-step*(i+.5),
            step*.97,
            'Paper' if i%4 else 'Ivory',
            .039,
            rng.uniform(-.003,.003),
            2
        )

    # Papeles que asoman entre las capas.
    for i,(x,z,m) in enumerate([
        (1.18,1.02,'Satin'),
        (1.21,-.59,'Guard'),
        (1.193,-.73,'Washi'),
        (1.175,.58,'Gold')
    ]):
        slab(
            q,
            1.11,
            x,
            .12,
            .157-(9*i+5)*step,
            .003,
            m,
            .017,
            z
        )

    q.finish('PageBlock')

    # Hojas independientes con pivote local sobre el borde.
    for i,name in enumerate(leaves):
        q=Mesh()

        grid(
            q,
            lambda u,v:(2.182*u,0,3.04*v-1.52),
            'Paper',
            40,
            3
        )

        o=q.finish(name,pos=(0,0,0))

        o.shape_key_add(name='Basis')

        bend=o.shape_key_add(name='Bend')
        rest=o.shape_key_add(name='Rest')

        for a,b in zip(bend.data,rest.data):
            x,_,z=a.co
            t=x/2.182

            # Ligero acortamiento proyectado mientras se curva.
            a.co=(
                x-.071*t,
                .228*sin(pi*t),
                z
            )

            # Arco al cruzar el lomo y descansar a la izquierda.
            b.co=(
                x-.065*ease(t,0,.32),
                -.239*ease(t,0,.32)+.033*sin(pi*t),
                z
            )


# ============================================================
# CORREA
# ============================================================

def strap():
    q=Mesh()

    path=[
        (.943,-.252),
        (1.142,-.252)
    ]

    for y,t0 in ((-.18,-pi/2),(.155,0)):
        path.extend(
            (
                1.162+.072*cos(t),
                y+.072*sin(t)
            )
            for t in np.linspace(t0,t0+pi/2,10)
        )

    path=path[:-4]

    rows=[]

    for i,(x,y) in enumerate(path):
        a,b=np.subtract(
            path[min(i+1,len(path)-1)],
            path[max(i-1,0)]
        )

        r=np.hypot(a,b)

        rows.append([
            (
                x+b*s/r,
                y-a*s/r,
                z
            )
            for s,z in rect(
                -.015,.015,.17,.009,n=3
            )
        ])

    q.rings(
        [r[::-1] for r in rows],
        'Leather'
    )

    # Costuras longitudinales integradas en la misma malla.
    edge=np.array([r[0][:2] for r in rows])

    dist=np.r_[
        0,
        np.cumsum(
            np.linalg.norm(
                np.diff(edge,axis=0),
                axis=1
            )
        )
    ]

    for z in (-.14,.14):
        for t in np.arange(.1,dist[-1]-.035,.048):
            tube(
                q,
                [
                    (
                        np.interp(s,dist,edge[:,0]),
                        np.interp(s,dist,edge[:,1]),
                        z
                    )
                    for s in (t,t+.017,t+.034)
                ],
                .0035,
                'Thread',
                5
            )

    q.finish('Strap',S)


# ============================================================
# BROCHE DE CORAZÓN
# ============================================================

def clasp():
    q=Mesh()

    def contour(s,y):
        return [
            (
                .95+s*.24*sin(t)**3,
                y,
                s*.014*(
                    13*cos(t)
                    -5*cos(2*t)
                    -2*cos(3*t)
                    -cos(4*t)
                    +2.5
                )
            )
            for t in -np.arange(64)*pi/32
        ]

    # Parte posterior.
    q.face(
        q.row(contour(.945,-.262))[::-1],
        'Gold'
    )

    # Borde dorado biselado.
    q.rings([
        contour(s,y)
        for s,y in [
            (.945,-.262),
            (1,-.273),
            (1,-.292),
            (.963,-.304),
            (.917,-.307),
            (.875,-.3)
        ]
    ],'Gold',False)

    # Esmalte convexo.
    q.rings([
        contour(s,y)
        for s,y in [
            (.885,-.298),
            (.838,-.311),
            (.68,-.326),
            (.45,-.333),
            (.2,-.337),
            (.06,-.338)
        ]
    ],'Enamel')

    q.finish(
        'HeartClasp',
        S,
        (.95,-.27,0)
    )

    panel(
        'HeartLabel',
        S,
        'Label',
        lambda u,v:(
            .8+.3*u,
            -.341,
            .3*v-.15
        ),
        pos=(.95,-.27,0)
    )


# ============================================================
# SEÑALADOR DE RASO
# ============================================================

def ribbon():
    q=Mesh()
    def silk(u,v):
        t=1-v
        w=ease(t,.03,.15)
        # Salida alineada con el espacio entre dos capas de papel.
        start=.157-22*.282/N-.02
        drape=(
            -.105*t*t
            +.024*sin(5*t)
            +.023*sin(pi*u+.86*t)
            +.006*sin(3*pi*u-3*t)
        )
        return (
            .13*(u-.5)-.076*sin(3.25*t)+.042*t,
            start*(1-w)+w*drape,
            -.585*t+.086*(1-abs(2*u-1))*t**7+.024*u*t
        )
    grid(q,silk,'Satin',16,40)
    o=q.finish('Ribbon')
    o.location=(-.73,.02,-1.52)


# ============================================================
# ANIMACIÓN
# ============================================================

def ease(t,a,b):
    x=max(0,min(1,(t-a)/(b-a)))
    return x*x*(3-2*x)


def animate():
    tracks={}

    def put(o,path,v):
        tracks.setdefault((o,path),[]).append(v)

    home={
        n:O[n].location.y
        for n in ('HeartClasp','HeartLabel')
    }

    # Muestreo explícito para que el clip se pueda recorrer
    # en ambos sentidos desde Three.js.
    for t in range(END+1):

        # Ejes locales Z.
        for n,a,b,d in (
            (S,6,26,115),
            (F,16,50,-90),
            ('SpineHinge',30,64,-90)
        ):
            put(
                O[n],
                'rotation_euler',
                radians(d)*ease(t,a,b)
            )

        # Despegue con rebote del cierre.
        for n,y in home.items():
            put(
                O[n],
                'location',
                y-np.interp(
                    t,
                    [0,4,7,9,10],
                    [0,.031,.002,.007,0]
                )
            )

        # Las hojas giran alrededor de pequeños radios
        # diferentes para conservar el orden de apilado.
        for i,n in enumerate(leaves):
            o=O[n]

            p=ease(t,26+2*i,66+2*i)
            a=-pi*p

            r=.027-.005*i

            put(o,'rotation_euler',a)
            put(o,'x',-1.059+r*sin(a))
            put(o,'location',-.125-r*cos(a))

            keys=o.data.shape_keys

            put(
                keys,
                'key_blocks["Bend"].value',
                sin(pi*p)
            )

            put(
                keys,
                'key_blocks["Rest"].value',
                ease(p,.73,1)*(
                    .985+.015*ease(t,74,78)
                )
            )

    # API de acciones con slots y capas para Blender 5.x.
    if bpy.app.version>=(4,4,0):
        act=bpy.data.actions.new('Open')

        strip=act.layers.new(
            'Open'
        ).strips.new(type='KEYFRAME')

    bags={}

    for (o,path),values in tracks.items():
        idx={
            'x':0,
            'location':1,
            'rotation_euler':2
        }.get(path,0)

        if path=='x':
            path='location'

        if o not in bags:
            ad=o.animation_data_create()

            if bpy.app.version>=(4,4,0):
                slot=act.slots.new(o.id_type,o.name)

                ad.action=act
                ad.action_slot=slot

                bags[o]=strip.channelbag(
                    slot,
                    ensure=True
                )

            else:
                # Compatibilidad para pruebas en Blender 4.3.
                ad.action=bpy.data.actions.new('Open')
                bags[o]=ad.action

        fc=bags[o].fcurves.new(path,index=idx)

        fc.keyframe_points.add(len(values))

        for t,(key,v) in enumerate(
            zip(fc.keyframe_points,values)
        ):
            key.co=t,v
            key.interpolation='LINEAR'

        fc.update()

    sc.frame_set(0)


# ============================================================
# EXPORTACIÓN Y VALIDACIÓN DEL GLB
# ============================================================

def export():
    opts=dict(
        filepath=str(out),
        export_format='GLB',
        export_yup=True,
        export_image_format='WEBP',
        export_image_quality=88,
        export_vertex_color='ACTIVE',
        export_animations=True,
        export_animation_mode='SCENE',
        export_anim_scene_split_object=False,
        export_frame_range=True,
        export_force_sampling=True,
        export_morph=True,
        export_morph_normal=True,
        export_morph_animation=True,
        export_current_frame=True
    )
    op=bpy.ops.export_scene.gltf
    valid=op.get_rna_type().properties.keys()
    if 'FINISHED' not in op(**{
        k:v for k,v in opts.items() if k in valid
    }):
        raise RuntimeError('Falló la exportación')
    raw=out.read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size])
    binary=raw[20+size:]
    for mat in doc['materials']:
        if mat['name'] in ('Foil','Label'):
            mat['alphaMode']='BLEND'
            mat.pop('alphaCutoff',None)
        if mat['name']=='Wing':
            mat['doubleSided']=True
    clips=doc.get('animations',[])
    if len(clips)!=1:
        raise RuntimeError('Clips: '+str(len(clips)))
    clips[0]['name']='Open'
    names=[n.get('name','') for n in doc['nodes']]
    targets={
        (names[c['target']['node']],c['target']['path'])
        for c in clips[0]['channels']
    }
    # Los cuatro nodos deben quedar libres para Three.js.
    if any(n.startswith('Snitch') for n,path in targets):
        raise RuntimeError('La Snitch recibió animación')
    for n in leaves:
        mesh=doc['meshes'][doc['nodes'][names.index(n)]['mesh']]
        if mesh['extras']['targetNames']!=['Bend','Rest']:
            raise RuntimeError(n)
    missing=set(required)-set(names)
    for group,path in (
        (leaves,['rotation','translation','weights']),
        ([S,F,'SpineHinge'],['rotation']),
        (['HeartClasp','HeartLabel'],['translation'])
    ):
        missing.update(
            n+'.'+k for n in group for k in path
            if (n,k) not in targets
        )
    j=json.dumps(doc,separators=(',',':')).encode()
    j+=b' '*(-len(j)%4)
    out.write_bytes(
        struct.pack(
            '<4sIII4s',b'glTF',2,
            20+len(j)+len(binary),len(j),b'JSON'
        )+j+binary
    )
    tris=sum(
        doc['accessors'][p['indices']]['count']//3
        for m in doc['meshes']
        for p in m['primitives']
    )
    flower_tris=ball_tris=0
    for node_data in doc['nodes']:
        if 'mesh' not in node_data:
            continue
        for prim in doc['meshes'][node_data['mesh']]['primitives']:
            mat=doc['materials'][prim['material']]
            if mat['name'] in ('Leather','Botanical'):
                if 'COLOR_0' not in prim['attributes']:
                    raise RuntimeError(
                        'Falta COLOR_0 en '+node_data['name']
                    )
            if node_data['name']=='DriedFlowers':
                flower_tris+=doc['accessors'][prim['indices']]['count']//3
            if node_data['name'].startswith('Snitch'):
                ball_tris+=doc['accessors'][prim['indices']]['count']//3
    count=len(doc['materials'])
    weight=out.stat().st_size
    report=(
        f'Snitch {ball_tris} | Flores {flower_tris} | '
        f'Triángulos {tris} | Materiales {count} | '
        f'GLB {weight} bytes | Open | {names}'
    )
    if (
        missing
        or tris>=60000
        or count>14
        or not 0<ball_tris<5000
        or not 0<flower_tris<5000
        or weight>=2000000
    ):
        raise RuntimeError(
            report+' | Revisar límites o faltantes '+str(missing)
        )
    return report


# ============================================================
# RENDERS DE ESTUDIO
# ============================================================

def preview():
    folder=Path(args.preview).resolve()
    folder.mkdir(exist_ok=True,parents=True)
    sc.render.engine='CYCLES'
    sc.cycles.samples=32
    sc.cycles.max_bounces=4
    sc.cycles.use_denoising=getattr(
        bpy.app.build_options,'openimagedenoise',False
    )
    sc.render.resolution_x=900
    sc.render.resolution_y=1100
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.world=bpy.data.worlds.new('Estudio')
    if not sc.world.node_tree:
        sc.world.use_nodes=True
    sc.world.node_tree.nodes.get(
        'Background'
    ).inputs[0].default_value=(.32,.27,.25,1)
    def aim(o,c):
        o.rotation_euler=(
            Vector(c)-o.location
        ).to_track_quat('-Z','Y').to_euler()
    for i,(pos,power,size,col) in enumerate([
        ((-3,-4,4),460,4,(1,.83,.67)),
        ((4,-3,1),260,3,(.83,.91,1)),
        ((-4,1,-2),370,2,(1,.64,.4))
    ]):
        light=bpy.data.lights.new('Softbox','AREA')
        light.energy=power
        light.size=size
        light.color=col
        aim(
            node('L'+str(i),pos=pos,data=light),
            (0,0,0)
        )
    cam=sc.camera=node(
        'Camera',data=bpy.data.cameras.new('Camera')
    )
    cam.data.type='ORTHO'
    # Ampliar los dos encuadres cerrados para incluir las alas.
    for name,t,c,v,s in [
        ('closed_front',0,(0,0,.005),(0,-7,0),4.55),
        ('closed_3q',0,(0,0,-.21),(-4,-7,2.6),4.85),
        ('edge_closeup',0,(.97,0,.37),(6,-3,1.7),2.12),
        ('opening_mid',40,(-.64,0,-.09),(3,-8,5),6.12),
        ('open',78,(-1.03,0,-.14),(.5,-8,2.3),7.63)
    ]:
        sc.frame_set(t)
        cam.location=Vector(c)+Vector(v)
        aim(cam,c)
        cam.data.ortho_scale=s
        sc.render.filepath=str(folder/(name+'.png'))
        bpy.ops.render.render(write_still=True)
    sc.frame_set(0)


# ============================================================
# EJECUCIÓN
# ============================================================

def vertex_paint(o,mat,colors):
    d=o.data
    attr=d.color_attributes.new(
        name='Tint',type='FLOAT_COLOR',domain='POINT'
    )
    rgba=np.ones((len(d.vertices),4),dtype='f')
    rgba[:,:3]=np.clip(colors,0,1)
    attr.data.foreach_set('color',rgba.ravel())
    d.color_attributes.active_color_index=0
    tree=M[mat].node_tree
    if not tree.nodes.get('Tint'):
        n=tree.nodes.new('ShaderNodeVertexColor')
        n.name=n.layer_name='Tint'
        tree.links.new(
            n.outputs['Color'],
            tree.nodes.get('Principled BSDF').inputs['Base Color']
        )
    d.update()


def finishes():
    def shader(name):
        return M[name].node_tree.nodes.get('Principled BSDF').inputs
    def rough(name,center,spread):
        tex=bpy.data.images[name+'_Roughness']
        a=np.array(tex.pixels[:],dtype='f').reshape(-1,4)
        a[:,1]=np.clip(
            center+spread*(a[:,1]-a[:,1].mean()),.1,.95
        )
        tex.pixels.foreach_set(a.ravel())
        tex.update()
        tex.pack()
    # Cuero más mate, grano fino y relieve reducido.
    rough('Leather',.635,.66)
    rough('Gold',.405,.82)
    tree=M['Leather'].node_tree
    normal=next(n for n in tree.nodes if n.type=='NORMAL_MAP')
    normal.inputs['Strength'].default_value=.29
    shader('Leather')['Specular IOR Level'].default_value=.29
    # Oro viejo ligeramente cobrizo.
    shader('Gold')['Base Color'].default_value=(.57,.365,.18,1)
    shader('Gold')['Metallic'].default_value=.87
    # Raso con reflejo direccional y brillo textil.
    satin=shader('Satin')
    satin['Roughness'].default_value=.235
    satin['Metallic'].default_value=.32
    satin['Sheen Weight'].default_value=.48
    satin['Sheen Tint'].default_value=(.97,.39,.46,1)
    satin['Sheen Roughness'].default_value=.31
    for name in ('FrontCover','BackCover','Spine','Strap'):
        o=O[name]
        d=o.data
        leather={
            i for f in d.polygons
            if d.materials[f.material_index].name=='Leather'
            for i in f.vertices
        }
        colors=np.ones((len(d.vertices),3))
        # Afinar el extremo del anclaje junto a la contratapa.
        # También corrige el recorrido de las últimas puntadas.
        if name=='Strap':
            axis=np.array([1.162,.155])
            for v in d.vertices:
                x,y,z=v.co
                if y>.184 and x>1.19:
                    vec=np.array([x,y])-axis
                    angle=np.arctan2(vec[1],vec[0])
                    r=np.linalg.norm(vec)
                    f=1-.59*ease(angle,.42,.82)
                    v.co.x,v.co.y=axis+vec*(.072+(r-.072)*f)/r
        def bell(x,w):
            return np.exp(-(x/w)**2)
        for i in leather:
            v=d.vertices[i]
            x,y,z=v.co
            if name=='Strap':
                wear=bell(abs(z)-.17,.009)
                shade=.18*bell(x-.954,.085)+.2*bell(y-.21,.034)
            elif name=='Spine':
                h=min(abs(z-a) for a in (-1.12,0,1.12))
                wear=(
                    bell(h,.037)*ease(L-x,.03,.07)
                    +.43*bell(abs(z)-Z,.018)
                )
                shade=(
                    .2*bell(h-.061,.014)
                    +.23*bell(x-L-.026,.016)
                )
            else:
                e=min(x-L-.028,X-x,Z-abs(z))
                wear=bell(e,.023)*(.7+.3*ease(abs(z),1.38,1.54))
                shade=.22*bell(x-L-.028,.027)
                if name=='FrontCover' and y<-.19:
                    groove=min(X-x,Z-abs(z),(x-L-.028)/.4)
                    shade+=(
                        .31*bell(groove-.068,.014)
                        +.32*bell(x+.936,.022)
                    )
            # #4A1226 convertido de sRGB a RGB lineal.
            base=np.array([.06848,.00605,.01938])
            worn=np.array([.018,.004,.0048])
            colors[i]=base*(1-shade)+wear*worn
        # Duplicar la frecuencia UV reduce el grano a la mitad.
        for loop in d.loops:
            if loop.vertex_index in leather:
                d.uv_layers.active.data[loop.index].uv*=2
        vertex_paint(o,'Leather',colors)


def dried_flowers():
    q=Mesh()
    colors=[]
    gen=np.random.default_rng(SEED+31)
    olive=np.array([.165,.192,.055])
    cream=np.array([.95,.895,.765])
    lilac=np.array([.336,.19,.43])
    def tint(rgb):
        colors.extend([rgb]*(len(q.v)-len(colors)))
    # Los tallos permanecen debajo de la polaroid y se elevan
    # suavemente cuando alcanzan el borde exterior del marco.
    def point(p,h):
        x,z=p
        return (x,-.238-h-.009*ease(-x,.783,.84),z)
    def petal(p,a,length,width,h,col,lift=.003):
        direction=np.array([cos(a),sin(a)])
        normal=np.array([-direction[1],direction[0]])
        for j,(t,w) in enumerate((
            (0,.07),(.38,.86),(.75,1),(1,.14)
        )):
            row=q.row([
                point(
                    p+direction*length*t+normal*width*w*k,
                    h+lift*sin(pi*t)*(.56+.44*(1-abs(k)))+.001*t
                )
                for k in (-1,0,1)
            ])
            tint(col*(.73+.32*t))
            if j:
                q.bridge(prev,row,'Botanical',False)
            prev=row
    def stem(start,end,bow):
        v=end-start
        a=np.arctan2(v[1],v[0])
        side=np.array([-sin(a),cos(a)])
        def at(t):
            return start+v*t+side*bow*sin(pi*t)
        tube(
            q,
            [point(at(t),0) for t in np.linspace(0,1,15)],
            .0026,'Botanical',5
        )
        tint(olive*.87)
        return at,a
    # Dos espigas de lavanda con flores alternadas.
    for j,(x,z) in enumerate([
        (-.892,-.346),
        (-1.012,-.529)
    ]):
        at,a=stem(
            np.array([-.655,-.919]),
            np.array([x,z]),
            .056-.04*j
        )
        for t,side in ((.37,1),(.48,-1),(.59,1)):
            petal(
                at(t),a+.57*side,.111,.015,.001,
                olive*gen.uniform(.79,1.2)
            )
        for k in range(10):
            t=.625+.039*k
            for side in (-1,1):
                s=t+gen.uniform(-.012,.012)
                v=at(s+.01)-at(s)
                angle=np.arctan2(v[1],v[0])+side*gen.uniform(.38,.86)
                col=(
                    lilac*gen.uniform(.71,1.31)
                    +np.array([.07,.075,.096])*(k/10)
                )
                petal(
                    at(s),angle,.042-.0014*k,.012,
                    .003+.0004*k,col,.004
                )
    # Tres flores blancas prensadas con centros ocre.
    for j,(x,z,r) in enumerate([
        (-.884,-.788,.064),
        (-.979,-.889,.052),
        (-.827,-1.026,.048)
    ]):
        end=np.array([x,z])
        at,a=stem(
            np.array([-.665,-.895]),
            end,
            .018*(j-1)
        )
        petal(at(.61),a+.84,.112,.019,.001,olive)
        petal(at(.69),a-.82,.094,.014,.002,olive*1.18)
        for i in range(9):
            w=i*2*pi/9+j+gen.uniform(-.09,.09)
            petal(
                end,w,r*gen.uniform(.87,1.1),
                r*.239,.008,cream,.004
            )
        q.rings([
            [
                point(end+size*np.array([cos(t),sin(t)]),h)
                for t in np.arange(10)*pi/5
            ]
            for size,h in (
                (.29*r,.009),
                (.285*r,.014),
                (.16*r,.017)
            )
        ],'Botanical')
        tint([.64,.33,.065])
    # Un único material y una única malla para todo el ramito.
    material('Botanical',(1,1,1),.83)
    o=q.finish('DriedFlowers',F)
    vertex_paint(o,'Botanical',colors)
    if 'DriedFlowers' not in required:
        required.append('DriedFlowers')
    if max(-y-Y for x,y,z in q.v)>.05:
        raise RuntimeError('El ramito supera el relieve permitido')


def guard_print():
    # Sobremuestreo 2x para conservar bordes nítidos a 512 px.
    v,u=(np.mgrid[:1024,:1024].astype('f')+.5)/1024
    row=np.floor(v*4)
    col=3*u+.4*(row%2)-.2
    kind=(np.floor(col)+2*(row%2))%3
    x=(col%1-.5)*4.8
    z=((v*4)%1-.48)*4
    # Corazón original.
    heart=(x*x+z*z-1)**3<x*x*z**3
    # Estrella de cuatro puntas con lados cóncavos.
    star=(np.abs(x/1.15)**.58+np.abs(z/1.2)**.58)<1
    # Rayo geométrico.
    bolt=np.zeros_like(heart)
    path=[
        (.1,1.15),(.92,1.15),(.15,.2),
        (.85,.2),(-.68,-1.1),(-.16,-.09),(-.88,-.09)
    ]
    for i,(a,b) in enumerate(path):
        c,d=path[i-1]
        if b!=d:
            bolt^=((z>b)!=(z>d))&(x<a+(c-a)*(z-b)/(d-b))
    mask=np.choose(kind.astype(int),[heart,bolt,star])
    alpha=mask.reshape(512,2,512,2).mean(axis=(1,3))[:,:,None]
    rgba=np.ones((512,512,4),dtype='f')
    rgba[:,:,:3]=(
        (1-alpha)*np.array([.98,.81,.747])
        +alpha*np.array([.787,.38,.4])
    )
    tex=next(
        n for n in M['Guard'].node_tree.nodes
        if n.type=='TEX_IMAGE'
    )
    im=bpy.data.images.new('Guard_512',512,512,alpha=False)
    im.pixels.foreach_set(rgba.ravel())
    im.update()
    im.pack()
    tex.image=im
    # Conservar el tamaño de los motivos originales.
    for loop in O['FrontEndpaper'].data.uv_layers.active.data:
        loop.uv.x/=3
        loop.uv.y/=2


def snitch():
    center=np.array([1.05,-.75,1.75])
    node('Snitch','AlbumRoot',center)
    material('Wing',(.96,.798,.495),.29,.28)
    s=M['Wing'].node_tree.nodes.get('Principled BSDF').inputs
    s['Sheen Weight'].default_value=.4
    s['Sheen Tint'].default_value=(1,.915,.73,1)
    s['Sheen Roughness'].default_value=.32
    # Esfera con eje ornamental ligeramente inclinado.
    q=Mesh()
    axis=np.array([.36,-.87,.33])
    axis/=np.linalg.norm(axis)
    u=np.cross([0,0,1],axis)
    u/=np.linalg.norm(u)
    v=np.cross(axis,u)
    angles=np.arange(36)*pi/18
    def ring(t,r,w=0):
        pts=[]
        for a in angles:
            b=t+w*cos(6*a)
            pts.append(
                center+r*(
                    cos(b)*axis+
                    sin(b)*(u*cos(a)+v*sin(a))
                )
            )
        return q.row(pts)
    profile=[
        (.12,.12),(.26,.12),(.39,.12),(.46,.12)
    ]
    # Dos filetes circulares con grabados a ambos lados.
    for t in (.535,.715):
        profile.extend([
            (t+b,r) for b,r in [
                (-.06,.12),
                (-.034,.115),
                (-.014,.119),
                (.014,.12),
                (.034,.115),
                (.06,.12)
            ]
        ])
    profile.extend([
        (.90,.12),(1.045,.12),(1.18,.12,.05)
    ])
    # Ranuras onduladas modeladas sobre la esfera.
    for t in (1.40,1.76):
        profile.extend([
            (t+b,r,.106) for b,r in [
                (-.057,.12),
                (-.021,.12),
                (0,.1135),
                (.021,.12),
                (.057,.12)
            ]
        ])
    profile.extend([
        (2,.12,.05),
        (2.2,.12),
        (2.31,.12),
        (2.35,.116),
        (2.39,.12),
        (2.55,.12),
        (2.72,.12),
        (2.88,.12),
        (3.02,.12)
    ])
    pole=q.row([center+.12*axis])[0]
    for i,params in enumerate(profile):
        cur=ring(*params)
        if i:
            q.bridge(cur,prev,'Gold')
        else:
            for j in range(len(cur)):
                q.face([pole,cur[j-1],cur[j]],'Gold')
        prev=cur
    pole=q.row([center-.12*axis])[0]
    for j in range(len(prev)):
        q.face([pole,prev[j],prev[j-1]],'Gold')
    # Fijar ambos puntos de articulación sobre la superficie.
    pivots=[
        center+[sign*np.sqrt(.12**2-.05**2),0,.05]
        for sign in (-1,1)
    ]
    for pivot in pivots:
        nearest=np.linalg.norm(
            np.array(q.v)-pivot,axis=1
        ).argmin()
        q.v[nearest]=pivot
    q.finish('SnitchBody','Snitch',center)
    # Ocho plumas por ala, con nervadura y curvatura longitudinal.
    for sign,suffix,pivot in zip((-1,1),'LR',pivots):
        q=Mesh()
        root=q.row([pivot])[0]
        lengths=(.44,.424,.4,.371,.337,.3,.258,.214)
        sections=(
            (.09,.091),
            (.25,.252),
            (.45,.45),
            (.62,.62),
            (.75,.719),
            (.86,.637),
            (.95,.33),
            (1,.012)
        )
        for i,length in enumerate(lengths):
            for j,(t,width) in enumerate(sections):
                a=.61-.104*i+.19*(1-t)
                pts=[]
                for k in (-1,-.19,0,.19,1):
                    b=a+.051*width*k/max(.09,t)
                    y=(
                        .041*sin(pi*t)
                        +.0035*width*(1-abs(k))
                        -.002*width*(k==0)
                    )
                    pts.append(
                        pivot+[
                            sign*length*t*cos(b),
                            y,
                            length*t*sin(b)
                        ]
                    )
                cur=q.row(pts if sign>0 else pts[::-1])
                if j:
                    q.bridge(cur,prev,'Wing',False)
                else:
                    for k in range(4):
                        q.face([root,cur[k],cur[k+1]],'Wing')
                prev=cur
        # Origen en la raíz del ala, con rotación y escala identidad.
        # Eje local Y en Blender, eje local Z en Three.js.
        q.finish('SnitchWing'+suffix,'Snitch',pivot)
    for n in ('Snitch','SnitchBody','SnitchWingL','SnitchWingR'):
        if n not in required:
            required.append(n)


def main():
    palette()
    node('AlbumRoot')
    node('SpineHinge','AlbumRoot',(L,B,0))
    node(F,'SpineHinge',(L,-B,0))
    node(S,'AlbumRoot',(1.208,.21,0))
    covers()
    stitches()
    spine()
    corners()
    cover_art()
    guard_print()
    pages()
    strap()
    clasp()
    ribbon()
    dried_flowers()
    finishes()
    snitch()
    animate()
    report=export()
    out.with_suffix('.glbz').write_bytes(gzip.compress(out.read_bytes(),9,mtime=0))
    out.unlink()
    if args.preview:
        preview()
    print(report)


if __name__=='__main__':
    try:
        main()

    except Exception:
        import traceback

        traceback.print_exc()
        sys.exit(1)
