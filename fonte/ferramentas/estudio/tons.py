"""Pecas que mudam de cor na pagina inicial ("Escolha a cor").

Para cada peca, gera:
  fonte/img/tons/<peca>.webp   so a luz e a sombra da peca, em cinza, com fundo transparente (o site pinta por cima)
  fonte/img/cor-<peca>.jpg     o vao vazio, ja com a sombra dela
  fonte/img/cor-<primeira>-pronta.jpg  a primeira peca pintada, para quem abre sem JavaScript
Rodar: python3 tons.py [peca]. A conta da cor e a mesma de fonte/js/cores.js."""
import json, os.path as _p
from pecas_cfg import *
N=960; IMG=_p.normpath(B+'../../img')+'/'; CHAO=(214,199,226); PAREDE=(246,241,249); TETO=1.12
# preta: foto de peca preta, o brilho vira luz (piso e forca). branca: foto de peca branca.
P={
'escultura':('escultura','preta',dict(alt=.86,larg=.86,base=.925,pitch=16,prof=.06,zen=40,forca=.42,contato=.6)),
'presepio':('presepio','branca',dict(alt=.74,larg=.80,base=.90,pitch=30,prof=.06,zen=38,forca=.42,contato=.6)),
'caveira':('caveira-frente','branca',dict(alt=.82,larg=.80,base=.915,pitch=22,prof=.06,zen=40,forca=.42,contato=.6)),
'dente':('dente','branca',dict(alt=.70,larg=.80,base=.89,pitch=26,prof=.06,zen=38,forca=.42,contato=.6)),
}
def luz_da_peca(f,m,tipo):
    s=m>.9
    if tipo=='preta':
        Y=f@np.array([.2126,.7152,.0722],np.float32); lo,hi=np.percentile(Y[s],[1,99.2])
        return (.47+.53*np.clip((Y-lo)/(hi-lo),0,1.1)**.8)**1.5
    L=srgb2lin(f)@np.array([.2126,.7152,.0722],np.float32); return np.clip(L/np.percentile(L[s],96),0,TETO)**1.12
def pinta(s,hexa):
    c=srgb2lin(np.array([int(hexa[i:i+2],16) for i in (1,3,5)],np.float32)/255)
    return (c*.97+.012)*s[...,None]+.045*np.clip(s,0,1)[...,None]**6
def quadro(n,cor=None):
    pc,tipo,k=P[n]; k=dict(k); f,m=pega(pc); s=luz_da_peca(f,m,tipo); h,w=m.shape
    alt,larg,base,pitch=(k.pop(x) for x in('alt','larg','base','pitch')); e=min(alt*N/h,larg*N/w); nh,nw=int(h*e),int(w*e); it=cv2.INTER_AREA if e<1 else cv2.INTER_CUBIC
    p=cv2.resize(s,(nw,nh),interpolation=it); a=cv2.resize(m,(nw,nh),interpolation=it).clip(0,1); x0=(N-nw)//2; y1=int(base*N); y0=y1-nh
    S=np.zeros((N,N),np.float32); A=np.zeros((N,N),np.float32); S[y0:y1,x0:x0+nw]=p; A[y0:y1,x0:x0+nw]=a
    chao=papel(N,N,CHAO,.70,(.30,.10),forca=.75,parede=PAREDE)*sombra(A,y1,pitch,**k)[...,None]
    return S,A,chao
if __name__=='__main__':
    cores={c['nome']:c['hex'] for c in json.load(open(B+'../../dados/cores.json',encoding='utf-8'))['pla']}; so=sys.argv[1:]; os.makedirs(IMG+'tons',exist_ok=True)
    for i,n in enumerate(P):
        if so and n not in so: continue
        S,A,chao=quadro(n); g=(lin2srgb(np.clip(S/TETO,0,1))*255+.5).astype(np.uint8)
        # por fora do contorno repete o tom da borda, para o reamostrador nao puxar preto
        solto=cv2.inpaint(g,((A<.6)&(cv2.dilate(A,np.ones((9,9)))>.02)).astype(np.uint8)*255,3,cv2.INPAINT_TELEA)
        from PIL import Image
        Image.fromarray(np.dstack([solto]*3+[(A*255+.5).astype(np.uint8)]),'RGBA').save(IMG+f'tons/{n}.webp',quality=80,alpha_quality=88,method=6)
        salva((lin2srgb(chao).clip(0,1)*255+.5).astype(np.uint8),IMG+f'cor-{n}.jpg',90)
        if i==0: salva((lin2srgb(pinta(S,cores['Preto'])*A[...,None]+chao*(1-A[...,None])).clip(0,1)*255+.5).astype(np.uint8),IMG+f'cor-{n}-pronta.jpg',92)
        print(n,os.path.getsize(IMG+f'tons/{n}.webp')//1024,'KB')
