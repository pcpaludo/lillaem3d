"""Cenas de estante: pecas em pe no tampo e, se for o caso, uma sentada na beirada."""
from pecas_cfg import *
from finais import IMG, C
def poe(f,m,W,H,alt_px,cx,base_px,rebate,cor):
    h,w=m.shape; e=alt_px/h; nh,nw=int(h*e),int(w*e); it=cv2.INTER_AREA if e<1 else cv2.INTER_LANCZOS4
    p=nitido(cv2.resize(f,(nw,nh),interpolation=it).clip(0,1),1.1,.45 if e<1 else .35); a=cv2.resize(m,(nw,nh),interpolation=it).clip(0,1)
    x0=int(cx-nw/2); y0=int(base_px-nh); P=np.zeros((H,W,3),np.float32); A=np.zeros((H,W),np.float32)
    xa,xb,ya,yb=max(0,x0),min(W,x0+nw),max(0,y0),min(H,y0+nh)
    P[ya:yb,xa:xb]=p[ya-y0:yb-y0,xa-x0:xb-x0]; A[ya:yb,xa:xb]=a[ya-y0:yb-y0,xa-x0:xb-x0]
    PL=srgb2lin(P); c=srgb2lin(np.array(CORES[cor],np.float32)/255); c=c/c.max()
    yy=(np.arange(H,dtype=np.float32)[:,None]-y0)/max(1,nh); d=cv2.distanceTransform((A>.5).astype(np.uint8),cv2.DIST_L2,3)
    k=rebate*np.clip(.30+.70*np.clip(yy,0,1)**2,0,1)*(.45+.55*np.exp(-d/(.035*H)))
    return PL*(1-k[...,None]*(1-c)),A,(x0,y0,nw,nh)
def estante(lista,W,H,yb,tampo='lilas-claro',frente='lilas',escurece=.72,luz=(.28,.10)):
    """lista de dicts: peca, alt (px), cx (px), base (px) ou assento (fracao da altura que fica na beirada)"""
    topo=papel(W,H,CORES[tampo],None,luz); fr=papel(W,H,CORES[frente],None,(.28,.35),seed=5)
    yy=np.arange(H,dtype=np.float32)[:,None]; q=np.clip((yy-yb)/max(1,H-yb),0,1)
    fr=fr*(escurece*(1-.30*q))[...,None]
    t=np.clip((yy-yb)/2.2+.5,0,1)
    u=max(W,H)/1500
    # luz que pega na quina do tampo
    quina=np.exp(-((yy-(yb-2.0*u))/(2.6*u))**2)*.30
    fundo=(topo*(1+quina[...,None]*.55))*(1-t[...,None])+fr*t[...,None]
    acima=(1-t); abaixo=t
    camadas=[]
    for it in lista:
        f,m=pega(it['peca'])
        if 'assento' in it: base=yb+it['alt']*(1-it['assento'])
        else: base=it['base']
        PL,A,cx=poe(f,m,W,H,it['alt'],it['cx'],base,it.get('rebate',.18),tampo); camadas.append((PL,A))
        if 'assento' in it:
            Aup=A*acima; Adn=A*abaixo
            s=sombra(Aup,yb,it.get('pitch',40),prof=.02,zen=it.get('zen',32),forca=.45,contato=.35,ao=.30,esc=1.0)
            fundo*=1-(1-s[...,None])*acima[...,None]
            dx,dy=int(34*u),int(16*u)
            sh=np.zeros_like(Adn); sh[dy:,dx:]=Adn[:H-dy,:W-dx]
            sh=np.maximum(sh*1.0,cv2.GaussianBlur(sh,(0,0),4*u))
            s1=cv2.GaussianBlur(sh,(0,0),9*u)*.50; s2=cv2.GaussianBlur(np.roll(np.roll(Adn,int(6*u),0),int(8*u),1),(0,0),4*u)*.35
            fundo*=(1-(1-(1-s1)*(1-s2))*abaixo)[...,None]
        else:
            s=sombra(A,base,it.get('pitch',42),prof=it.get('prof',.045),zen=it.get('zen',34),forca=.48,esc=1.0)
            fundo*=1-(1-s[...,None])*acima[...,None]
    for PL,A in sorted(camadas,key=lambda c:np.where(c[1].max(1)>.3)[0].max()):
        fundo=PL*A[...,None]+fundo*(1-A[...,None])
    return (lin2srgb(fundo).clip(0,1)*255+.5).astype(np.uint8)
def jesus(W,H,alt,yb,cx=.5):
    return estante([dict(peca='jesus',alt=alt*H,cx=cx*W,assento=.715)],W,H,yb*H)
def grupo(W,H,k,yb,x):
    """escala real: presepio 11 cm, Aparecida 17, cruz 18, Jesus 11"""
    return estante([
      dict(peca='aparecida',alt=1.52*k,cx=x[1]*W,base=yb*H-.13*k,pitch=52,prof=.05),
      dict(peca='cruz',alt=1.27*k,cx=x[3]*W,base=yb*H-.30*k,pitch=45,prof=.03),
      dict(peca='presepio',alt=1.0*k,cx=x[0]*W,base=yb*H-.18*k,pitch=42,prof=.05),
      dict(peca='jesus',alt=.98*k,cx=x[2]*W,assento=.715)],W,H,yb*H,tampo='lilas-claro',frente='lilas')
def grupo_retrato(W,H,k,yb):
    """duas fileiras: presepio e cruz atras, Aparecida na frente e Jesus na beirada"""
    return estante([
      dict(peca='presepio',alt=1.0*k,cx=.215*W,base=yb*H-1.06*k,pitch=42,prof=.05),
      dict(peca='cruz',alt=1.27*k,cx=.775*W,base=yb*H-1.02*k,pitch=45,prof=.03),
      dict(peca='aparecida',alt=1.52*k,cx=.48*W,base=yb*H-.12*k,pitch=52,prof=.05),
      dict(peca='jesus',alt=.98*k,cx=.815*W,assento=.715)],W,H,yb*H,tampo='lilas-claro',frente='lilas')
def mini_tres(W,H,tampo='uva',frente='vinho',alt=.52,yb=.70,xs=(.19,.50,.81)):
    """os tres Mini Jesus com ovelhinha na beirada"""
    return estante([dict(peca=p,alt=alt*H,cx=x*W,assento=.712,rebate=.10) for p,x in zip(('minijesus-1','minijesus-2','minijesus-3'),xs)],W,H,yb*H,tampo=tampo,frente=frente)
def mini_um(W,H,tampo='lilas-claro',frente='lilas',alt=.72,yb=.70):
    return estante([dict(peca='minijesus-frente',alt=alt*H,cx=.5*W,assento=.715,rebate=.10)],W,H,yb*H,tampo=tampo,frente=frente)
def mini_lados(W,H,tampo='lilas',frente='uva',alt=.54,yb=.70,xs=(.27,.73)):
    return estante([dict(peca=p,alt=alt*H,cx=x*W,assento=.735,rebate=.10) for p,x in zip(('minijesus-dir','minijesus-esq'),xs)],W,H,yb*H,tampo=tampo,frente=frente)
if __name__=='__main__':
    import sys
    if 'mini' in sys.argv:   # python3 borda.py mini: site, estante do inicio e Instagram
        N=(1200,1500); V=(1518,1770); D=os.path.join(B,'..','..','instagram','fotos','')
        salva(mini_tres(*N),IMG+'mini-jesus.jpg',90); salva(mini_um(*N),IMG+'mini-jesus-perto.jpg',90); salva(mini_lados(*N),IMG+'mini-jesus-lado.jpg',90)
        salva(mini_um(800,800,'uva','vinho',.86),IMG+'nicho-mini-jesus.jpg',90)
        salva(mini_tres(*V,alt=.555),D+'mini-jesus.jpg',94); salva(mini_um(*V,alt=.78),D+'mini-jesus-perto.jpg',94); salva(mini_lados(*V,alt=.58),D+'mini-jesus-lado.jpg',94)
        sys.exit()
    salva(jesus(1600,2000,.74,.665),IMG+'jesus-sentado.jpg',90)
    salva(grupo(2000,1600,610,.80,(.155,.405,.625,.835)),IMG+'religiosos-juntos.jpg',90)
    salva(grupo_retrato(1600,2000,640,.825),IMG+'religiosos-grupo.jpg',90)
