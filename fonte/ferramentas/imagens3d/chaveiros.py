"""Chaveiros com 'Sua logo' em 3D: tres pecas penduradas, em duas cores cada."""
import bpy, math, sys
from mathutils import Vector
a=sys.argv; ESC=float(a[a.index('--esc')+1]) if '--esc' in a else 1; SPP=int(a[a.index('--spp')+1]) if '--spp' in a else 200; SAIDA=a[a.index('--saida')+1]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
import os
POP=bpy.data.fonts.load(os.environ.get('LETRA','/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf')); FA=bpy.data.fonts.load(os.environ['ICONES'])  # letra e desenhos: ver LEIA.md
def lin(h): h=h.lstrip('#'); return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(0,2,4))+(1,)
def pla(n,cor,ang=45,forca=.42,rug=.45):
    m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(cor); b.inputs['Roughness'].default_value=rug
    for k,v in(('Specular IOR Level',.45),('Subsurface Weight',.06),('Subsurface Scale',.05)):
        if k in b.inputs: b.inputs[k].default_value=v
    t=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,math.radians(ang)); L.new(t.outputs['Object'],mp.inputs['Vector'])
    w=N.new('ShaderNodeTexWave'); w.wave_type='BANDS'; w.bands_direction='X'; w.wave_profile='SIN'; w.inputs['Scale'].default_value=1/.045/ (2*math.pi)*2*math.pi/ (math.pi*2) *1.0
    w.inputs['Scale'].default_value=7.2; w.inputs['Distortion'].default_value=.12; w.inputs['Detail'].default_value=1; w.inputs['Detail Scale'].default_value=1.5; L.new(mp.outputs['Vector'],w.inputs['Vector'])
    z=N.new('ShaderNodeTexWave'); z.wave_type='BANDS'; z.bands_direction='Z'; z.inputs['Scale'].default_value=15; L.new(t.outputs['Object'],z.inputs['Vector'])
    g=N.new('ShaderNodeNewGeometry'); vt=N.new('ShaderNodeVectorTransform'); vt.vector_type='NORMAL'; vt.convert_from='WORLD'; vt.convert_to='OBJECT'; L.new(g.outputs['True Normal'],vt.inputs[0])
    sp=N.new('ShaderNodeSeparateXYZ'); L.new(vt.outputs[0],sp.inputs[0]); ab=N.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; L.new(sp.outputs['Z'],ab.inputs[0]); gt=N.new('ShaderNodeMath'); gt.operation='GREATER_THAN'; gt.inputs[1].default_value=.7; L.new(ab.outputs[0],gt.inputs[0])
    mx=N.new('ShaderNodeMix'); mx.data_type='FLOAT'; L.new(gt.outputs[0],mx.inputs['Factor']); L.new(z.outputs['Fac'],mx.inputs[2]); L.new(w.outputs['Fac'],mx.inputs[3])
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=forca; bp.inputs['Distance'].default_value=.011; L.new(mx.outputs[0],bp.inputs['Height']); L.new(bp.outputs['Normal'],b.inputs['Normal'])
    return m
def liso(n,cor,rug=.5,metal=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(cor); b.inputs['Roughness'].default_value=rug; b.inputs['Metallic'].default_value=metal; return m
def ret(sp_list,cu,w,h,r,cx=0,cy=0):
    k=.5523*r; P=[]
    for x,y,d1,d2 in((w/2,h/2-r,(0,-1),(0,k)),(w/2-r,h/2,(k,0),(-1,0)),(-w/2+r,h/2,(1,0),(-k,0)),(-w/2,h/2-r,(0,k),(0,-1)),(-w/2,-h/2+r,(0,1),(0,-k)),(-w/2+r,-h/2,(-k,0),(1,0)),(w/2-r,-h/2,(-1,0),(k,0)),(w/2,-h/2+r,(0,-k),(0,1))):
        f=lambda d:(d[0]*(.3 if abs(d[0])==1 else 1),d[1]*(.3 if abs(d[1])==1 else 1)); a1,a2=f(d1),f(d2); P.append(((x+cx,y+cy),(x+cx+a1[0],y+cy+a1[1]),(x+cx+a2[0],y+cy+a2[1])))
    s=cu.splines.new('BEZIER'); s.bezier_points.add(len(P)-1); s.use_cyclic_u=True; s.resolution_u=16
    for b,(c,l,rr) in zip(s.bezier_points,P): b.co=(*c,0); b.handle_left_type=b.handle_right_type='FREE'; b.handle_left=(*l,0); b.handle_right=(*rr,0)
def circ(cu,r,cx,cy):
    s=cu.splines.new('BEZIER'); s.bezier_points.add(3); s.use_cyclic_u=True; s.resolution_u=20; k=.5523*r
    for b,(x,y,tx,ty) in zip(s.bezier_points,((r,0,0,1),(0,r,-1,0),(-r,0,0,-1),(0,-r,1,0))): b.co=(x+cx,y+cy,0); b.handle_left_type=b.handle_right_type='FREE'; b.handle_left=(x+cx-tx*k,y+cy-ty*k,0); b.handle_right=(x+cx+tx*k,y+cy+ty*k,0)
def chapa(n,mat,esp,pai,z,f,bis=.018):
    cu=bpy.data.curves.new(n,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; f(cu); cu.extrude=esp/2-bis; cu.bevel_depth=bis; cu.bevel_resolution=3; cu.materials.append(mat)
    o=bpy.data.objects.new(n,cu); C.objects.link(o); o.parent=pai; o.location=(0,0,z); return o
def texto(t,fonte,tam,mat,pai,x,y,z,esp=.09,esq=1.0):
    cu=bpy.data.curves.new(t,'FONT'); cu.body=t; cu.font=fonte; cu.size=tam; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=esp/2-.012; cu.bevel_depth=.012; cu.bevel_resolution=2; cu.space_character=esq; cu.materials.append(mat); cu.resolution_u=16
    o=bpy.data.objects.new(t,cu); C.objects.link(o); o.parent=pai; o.location=(x,y,z); return o
def anel(R,r,mat,loc,rot,esc=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_segments=96,minor_segments=24,major_radius=R,minor_radius=r,location=loc,rotation=rot); o=bpy.context.object; o.scale=esc; o.data.materials.append(mat); bpy.ops.object.shade_smooth(); return o
ACO=liso('aco','#C9C7C4',.22,1); MAD=liso('madeira','#E9D2B2',.55)
LW,LH,ESP=3.5,5.0,.32
def chaveiro(x,zpino,y,corpo,relevo,icone,giro,tomba):
    """x,zpino: onde fica o pino; y: distancia da parede (negativo = mais perto da camera)"""
    M1,M2=pla('c'+corpo,corpo,45),pla('r'+relevo+corpo,relevo,-45,.18)
    # pino e argola
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.26,depth=2.2,location=(x,y+.55,zpino),rotation=(math.pi/2,0,0)); p=bpy.context.object; p.data.materials.append(MAD); bpy.ops.object.shade_smooth()
    m=p.modifiers.new('b','BEVEL'); m.width=.05; m.segments=3
    R=1.12; topo=zpino+.26; c=topo-R+.085+.0; c=zpino+.26-(R-.085)
    for d in(-.075,.075): anel(R,.078,ACO,(x,y+d,c),(math.pi/2,0,0))
    z=c-R; 
    # tres elos
    e=.30; k=z+.10
    for i in range(3):
        anel(.17,.042,ACO,(x,y,k-.20-i*.36),(math.pi/2,0,0) if i%2 else (math.pi/2,0,math.pi/2),(1,1.45,1))
    zt=k-.20-2*.36-.17
    v=bpy.data.objects.new('e',None); C.objects.link(v); v.location=(x,y,zt); v.rotation_euler=(math.pi/2,tomba,giro)
    g=bpy.data.objects.new('g',None); C.objects.link(g); g.parent=v; g.location=(0,-LH/2+.54,0)
    hy=LH/2-.54
    chapa('corpo',M1,ESP,g,0,lambda cu:(ret(None,cu,LW,LH,.52),circ(cu,.24,0,hy)))
    zr=ESP/2+.04
    chapa('borda',M2,.09,g,zr,lambda cu:(ret(None,cu,LW-.22,LH-.22,.43),ret(None,cu,LW-.46,LH-.46,.32)),.012)
    chapa('olho',M2,.09,g,zr+.016,lambda cu:(circ(cu,.41,0,hy),circ(cu,.25,0,hy)),.012)
    texto(icone,FA,1.5,M2,g,0,.52,zr)
    texto('SUA',POP,.96,M2,g,0,-.80,zr,esq=1.02); texto('LOGO',POP,.96,M2,g,0,-1.62,zr,esq=1.02)
    return v
PAW,CAFE,CHAVE='\uf1b0','\uf7b6','\uf0ad'
chaveiro(0,3.95,-1.7,'#4A1830','#F3ECE4',CAFE,math.radians(4),math.radians(-1.2))
chaveiro(-3.86,5.0,-.9,'#F4BE12','#2B1620',PAW,math.radians(13),math.radians(1.6))
chaveiro(3.9,4.75,-.9,'#C3222A','#F6F1EC',CHAVE,math.radians(-14),math.radians(-1.5))
# parede com curva
w=liso('parede','#C4B0DB',.85); bpy.ops.mesh.primitive_plane_add(size=80,location=(0,1.05,0),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(w)
def luz(n,loc,alvo,tam,en,cor=(1,1,1)):
    l=bpy.data.lights.new(n,'AREA'); l.shape='DISK'; l.size=tam; l.energy=en; l.color=cor; o=bpy.data.objects.new(n,l); C.objects.link(o); o.location=loc; o.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
luz('chave',(-13,-15,15),(0,0,0),7,3700,(1,.97,.93)); luz('enche',(15,-16,3),(0,0,0),16,950,(.93,.93,1)); luz('raspa',(3,-6,17),(0,0,2),5,650)
S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; bg=S.world.node_tree.nodes['Background']; bg.inputs[0].default_value=(1,.98,1,1); bg.inputs[1].default_value=.34
cam=bpy.data.cameras.new('c'); cam.lens=85; cam.sensor_width=36; cam.sensor_fit='AUTO'; o=bpy.data.objects.new('c',cam); C.objects.link(o); S.camera=o
o.location=(1.0,-29.4,1.1); alvo=Vector((0,-1.2,-.02)); o.rotation_euler=(alvo-o.location).to_track_quat('-Z','Y').to_euler(); cam.dof.use_dof=True; cam.dof.focus_distance=(Vector((0,-1.9,0))-o.location).length; cam.dof.aperture_fstop=1.1
R=S.render; R.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.use_adaptive_sampling=True; S.cycles.adaptive_threshold=.012; S.cycles.max_bounces=8
R.resolution_x=int(1080*ESC); R.resolution_y=int(1350*ESC); R.resolution_percentage=100; R.image_settings.file_format='PNG'; R.filepath=SAIDA; R.threads_mode='FIXED'; R.threads=2
S.view_settings.view_transform='Standard'; S.view_settings.look='None'; S.view_settings.exposure=0
if '--faixa' in a:  # refaz so uma faixa: --faixa .27 .46 (de cima para baixo)
    i=a.index('--faixa'); y0,y1=float(a[i+1]),float(a[i+2]); R.use_border=True; R.border_min_x,R.border_max_x=0,1; R.border_min_y,R.border_max_y=1-y1,1-y0
bpy.ops.render.render(write_still=True)
