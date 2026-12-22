# tipo: branco/preto/cor ; tratamento por peca
from cena import *
TR={
 'branco':dict(pts=((2,.42),(30,.71),(60,.86),(98.5,.965)),sat=.10,wb=True,loc=.22,rd=3),
 'preto': dict(pts=((2,.055),(40,.155),(80,.27),(98.5,.47)),sat=.25,wb=False,loc=.12,rd=6),
 'cinza': dict(pts=((2,.16),(40,.44),(80,.66),(98.5,.88)),sat=.55,wb=False,loc=.25,rd=3),
 'cor':   dict(pts=None,sat=1.0,wb=False,loc=.20,rd=3),
}
def prepara(n,tipo,giro=0,mask={},tira=None,**kw):
    c,m=carrega(n)
    if tira is not None: m=m*tira(c,m)
    m=limpa_mascara(m,**mask)
    fp=f'saida/{n}_f.npy'
    if os.path.exists(fp) and os.path.getmtime(fp)>os.path.getmtime(f'mascara/{n}.png'): f=np.load(fp).astype(np.float32)/255
    else:
        f=frente(c,m); np.save(fp,(f*255).astype(np.uint8))
    t=dict(TR[tipo]); t.update(kw)
    if t['rd']: f=ruido(f,t['rd'])
    if t['wb']: f=branco(f,m,pct=(40,97))
    if t['pts']: f=curva(f,m,t['pts'],sat=t['sat'])
    f=local(f,m,.012,t['loc'])
    if tipo=='branco': f=np.clip(f*np.array([1.0,.992,.975],np.float32),0,1)
    f,m=recorta(f,m); f,m=gira(f,m,giro)
    np.savez_compressed(f'saida/{n}.npz',f=(f*255).astype(np.uint8),m=(m*255).astype(np.uint8))
    return f,m
def pega(n):
    """recorte da peca: RGB e alfa, 0 a 1"""
    a=cv2.imread(B+f'recortes/{n}.webp',cv2.IMREAD_UNCHANGED).astype(np.float32)/255
    return a[...,2::-1].copy(),a[...,3].copy()
