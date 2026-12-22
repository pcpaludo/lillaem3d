"""Peca de reposicao: a engrenagem velha partida e a nova, igual, ao lado."""
import bpy, bmesh, math, sys
from mathutils import Vector, noise
a=sys.argv; ESC=float(a[a.index('--esc')+1]) if '--esc' in a else 1; SPP=int(a[a.index('--spp')+1]) if '--spp' in a else 200; SAIDA=a[a.index('--saida')+1]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def lin(h): h=h.lstrip('#'); return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(0,2,4))+(1,)
def mat(n,cor,rug=.5,sub=.05,linhas=0,ang=40):
    m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; b.inputs['Base Color'].default_value=lin(cor); b.inputs['Roughness'].default_value=rug; b.inputs['Subsurface Weight'].default_value=sub; b.inputs['Subsurface Scale'].default_value=.06
    if linhas:
        t=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,math.radians(ang)); L.new(t.outputs['Object'],mp.inputs['Vector'])
        w=N.new('ShaderNodeTexWave'); w.bands_direction='X'; w.inputs['Scale'].default_value=7; w.inputs['Distortion'].default_value=.15; L.new(mp.outputs['Vector'],w.inputs['Vector'])
        z=N.new('ShaderNodeTexWave'); z.bands_direction='Z'; z.inputs['Scale'].default_value=14; L.new(t.outputs['Object'],z.inputs['Vector'])
        g=N.new('ShaderNodeNewGeometry'); vt=N.new('ShaderNodeVectorTransform'); vt.vector_type='NORMAL'; vt.convert_from='WORLD'; vt.convert_to='OBJECT'; L.new(g.outputs['True Normal'],vt.inputs[0]); sp=N.new('ShaderNodeSeparateXYZ'); L.new(vt.outputs[0],sp.inputs[0])
        gt=N.new('ShaderNodeMath'); gt.operation='GREATER_THAN'; gt.inputs[1].default_value=.7; L.new(sp.outputs['Z'],gt.inputs[0]); mx=N.new('ShaderNodeMix'); mx.data_type='FLOAT'; L.new(gt.outputs[0],mx.inputs['Factor']); L.new(z.outputs['Fac'],mx.inputs[2]); L.new(w.outputs['Fac'],mx.inputs[3])
        bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=linhas; bp.inputs['Distance'].default_value=.012; L.new(mx.outputs[0],bp.inputs['Height']); L.new(bp.outputs['Normal'],b.inputs['Normal'])
    return m
def solido(n,laços,z0,z1,bis=.035):
    cu=bpy.data.curves.new(n,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'
    for P in laços:
        s=cu.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u=True
        for p,(x,y) in zip(s.points,P): p.co=(x,y,0,1)
    cu.extrude=(z1-z0)/2-bis; cu.bevel_depth=bis; cu.bevel_resolution=2; o=bpy.data.objects.new(n,cu); C.objects.link(o); o.location=(0,0,(z0+z1)/2); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); q=bpy.data.objects.new(n,me); C.objects.link(q); me.transform(o.matrix_world); bpy.data.objects.remove(o)
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return q
circ=lambda r,n=96,cx=0,cy=0:[(cx+r*math.cos(2*math.pi*i/n),cy+r*math.sin(2*math.pi*i/n)) for i in range(n)]
def dentes(Z=16,rr=1.72,re=2.25):
    P=[]; p=2*math.pi/Z
    for k in range(Z):
        c=k*p
        for f,r in((-.36,rr),(-.315,rr+.03),(-.27,rr+.10),(-.20,(rr+re)/2+.03),(-.135,re-.05),(-.105,re),(-.05,re+.012),(.05,re+.012),(.105,re),(.135,re-.05),(.20,(rr+re)/2+.03),(.27,rr+.10),(.315,rr+.03),(.36,rr)): P.append((r*math.cos(c+f*p),r*math.sin(c+f*p)))
    return P
def furoD(r): return [(x,min(y,r*.62)) for x,y in circ(r,72)]
def boo(o,c,op,apaga=True):
    m=o.modifiers.new('b','BOOLEAN'); m.object=c; m.operation=op; m.solver='EXACT'; m.material_mode='TRANSFER'; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); o.select_set(False)
    if apaga: bpy.data.objects.remove(c)
def engrenagem(n,m):
    o=solido(n,[dentes(),circ(1.36)],0,.92)
    alma=solido('alma',[circ(1.42),circ(.66)]+[circ(.215,48,1.03*math.cos(t),1.03*math.sin(t)) for t in(i*2*math.pi/6 for i in range(6))],.18,.62); cubo=solido('cubo',[circ(.72),furoD(.36)],0,1.18)
    boo(o,alma,'UNION'); boo(o,cubo,'UNION'); o.data.materials.clear(); o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth=True
    md=o.modifiers.new('n','NODES') if False else None
    return o
def liso(o,ang=34):
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang)); o.select_set(False)
def corte(ang,dist,m,sem=3,esp=None):
    n=150; T=5.4; bm=bmesh.new(); f=lambda y,z,s:dist+noise.noise(Vector((y*1.0+sem,z*.5,s)))*.36+noise.noise(Vector((y*3.1+sem,z*1.4,1)))*.11+noise.noise(Vector((y*8,z*3,2)))*.03
    A=[[bm.verts.new((f(y:=(i/n-.5)*T,z:=(j/12)*2.6-.6,0),y,z)) for j in range(13)] for i in range(n+1)]
    X=(lambda v:7) if esp is None else (lambda v:v.co.x+esp*max(.05,(v.co.y+T/2)/T))
    B=[[bm.verts.new((X(v),v.co.y,v.co.z)) for v in l] for l in A]
    for i in range(n):
        for j in range(12): bm.faces.new((A[i][j],A[i+1][j],A[i+1][j+1],A[i][j+1])); bm.faces.new((B[i][j],B[i][j+1],B[i+1][j+1],B[i+1][j]))
    for i in range(n): bm.faces.new((A[i][0],B[i][0],B[i+1][0],A[i+1][0])); bm.faces.new((A[i][12],A[i+1][12],B[i+1][12],B[i][12]))
    for j in range(12): bm.faces.new((A[0][j],A[0][j+1],B[0][j+1],B[0][j])); bm.faces.new((A[n][j],B[n][j],B[n][j+1],A[n][j+1]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('corte'); bm.to_mesh(me); bm.free(); me.materials.append(m); o=bpy.data.objects.new('corte',me); C.objects.link(o); o.rotation_euler=(0,0,ang); bpy.context.view_layer.update(); return o
VELHA=mat('velha','#8C8783',.36,.03); FRAT=mat('frat','#C2BDB6',.75,.05); NOVA=mat('nova','#6A3FA3',.40,.05,.62)
ANG=math.radians(-98)
v1=engrenagem('velha',VELHA); v2=v1.copy(); v2.data=v1.data.copy(); C.objects.link(v2)
c=corte(ANG,1.02,FRAT); boo(v1,c,'DIFFERENCE',False); boo(v2,c,'INTERSECT')
# rachadura do furo ate a borda, do outro lado
r=corte(math.radians(-98+148),0,FRAT,9,.085); r.location=(0,0,0); bpy.context.view_layer.update()
bl=bpy.data.meshes.new('m'); 
bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bm.to_mesh(bl); bm.free(); q=bpy.data.objects.new('m',bl); C.objects.link(q); an=math.radians(-98+148+90); q.scale=(2.2,1.6,4); q.rotation_euler=(0,0,an); q.location=(1.45*math.cos(an),1.45*math.sin(an),.5); bpy.context.view_layer.update(); boo(r,q,'INTERSECT'); boo(v1,r,'DIFFERENCE')
for o in(v1,v2): liso(o,40)
v1.location=(-1.95,1.95,0); v1.rotation_euler=(0,0,math.radians(6))
d=1.02; v2.location=(-1.95+d*math.cos(ANG-.22),1.95+d*math.sin(ANG-.22)-.10,0); v2.rotation_euler=(math.radians(-7),math.radians(5),math.radians(-19)); bpy.context.view_layer.update(); v2.location.z-=min((v2.matrix_world@x.co).z for x in v2.data.vertices)
n=engrenagem('nova',NOVA); liso(n,34); n.location=(1.85,-1.35,0); n.rotation_euler=(0,0,math.radians(9))
PAP=mat('papel','#E9DCD2',.88,0)
bpy.ops.mesh.primitive_plane_add(size=120,location=(0,0,0)); bpy.context.object.data.materials.append(PAP)
def luz(n,loc,alvo,tam,en,cor=(1,1,1)):
    l=bpy.data.lights.new(n,'AREA'); l.shape='DISK'; l.size=tam; l.energy=en; l.color=cor; o=bpy.data.objects.new(n,l); C.objects.link(o); o.location=loc; o.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
luz('chave',(-19,10,17),(0,0,0),6,3600,(1,.97,.93)); luz('enche',(13,-10,13),(0,0,0),15,640,(.93,.93,1)); luz('raspa',(2,15,6),(0,0,.5),4,420)
S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; bg=S.world.node_tree.nodes['Background']; bg.inputs[0].default_value=(1,.98,1,1); bg.inputs[1].default_value=.36
cam=bpy.data.cameras.new('c'); cam.lens=85; cam.sensor_width=36; o=bpy.data.objects.new('c',cam); C.objects.link(o); S.camera=o
o.location=(.4,-19.2,23.6); alvo=Vector((-.05,-.05,.3)); o.rotation_euler=(alvo-o.location).to_track_quat('-Z','Y').to_euler(); cam.dof.use_dof=True; cam.dof.focus_distance=(Vector((.6,-.6,.9))-o.location).length; cam.dof.aperture_fstop=2.4
R=S.render; R.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.use_adaptive_sampling=True; S.cycles.adaptive_threshold=.012; S.cycles.max_bounces=8
R.resolution_x=int(1080*ESC); R.resolution_y=int(1350*ESC); R.resolution_percentage=100; R.image_settings.file_format='PNG'; R.filepath=SAIDA; R.threads_mode='FIXED'; R.threads=2
S.view_settings.view_transform='Standard'; S.view_settings.look='None'
bpy.ops.render.render(write_still=True)
