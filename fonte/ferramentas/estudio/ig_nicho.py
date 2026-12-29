"""Fotos no formato do vao do feed (1012x1180, em 1.5x) a partir das pecas ja tratadas."""
from finais import *
from borda import estante, jesus
D=os.path.join(B,'..','..','instagram','fotos','')
W,H=1518,1770
K={
'presepio':dict(alt=.72,larg=.80,base=.875),'aparecida':dict(alt=.84,larg=.80,base=.93),'cruz-espinhos':dict(alt=.82,larg=.86,base=.92),
'escultura':dict(alt=.86,larg=.90,base=.935,horizonte=.64),'escultura-costas':dict(alt=.84,larg=.90,base=.93,horizonte=.64),
'organizador-controles-tv':dict(alt=.88,larg=.84,base=.935),'organizador':dict(alt=.86,larg=.95,base=.90),'porta-controles':dict(alt=.84,larg=.80,base=.92),
'dragao':dict(alt=.93,larg=.93,base=.965),'batata':dict(alt=.82,larg=.82,base=.92),'porta-cotonete':dict(alt=.66,larg=.90,base=.80),
'organizador-pia':dict(alt=.80,larg=.92,base=.91),'chaveiro-logo':dict(alt=.5,larg=.86,base=.655),'puxador':dict(alt=.46,larg=.54,base=.745),
'caveira':dict(alt=.80,larg=.86,base=.91),'dente':dict(alt=.76,larg=.82,base=.90),'suporte-controle':dict(alt=.68,larg=.88,base=.82),
'caveira-lado':dict(alt=.74,larg=.90,base=.875),'organizador-pia-tras':dict(alt=.70,larg=.92,base=.83),
'porta-controle-uso':dict(alt=.86,larg=.86,base=.92),'porta-controle-frente':dict(alt=.56,larg=.92,base=.70),'porta-controle-cima':dict(alt=.56,larg=.92,base=.66),'porta-controle-lado':dict(alt=.78,larg=.74,base=.90),
'estojo':dict(alt=.90,larg=.92,base=.94),'estojo-aberto':dict(alt=.86,larg=.92,base=.76),'estojo-frente':dict(alt=.86,larg=.66,base=.93),
}
if __name__=='__main__':
    so=sys.argv[1:]
    for n,aj in K.items():
        if so and n not in so: continue
        pc,tipo,pk,cor,_,mk=C[n]; k=dict(mk); k.update(aj); f,m=pega(pc)
        salva(monta(f,m,cor,W,H,**dict(k)),D+n+'.jpg',94)
        cv2.imwrite(D+n+'-vazio.jpg',vazio(cor,W,H,k)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,92])
    if so: sys.exit()
    salva(jesus(W,H,.80,.665),D+'jesus-sentado.jpg',94)
    k=600; yb=.83
    g=estante([
      dict(peca='presepio',alt=1.0*k,cx=.20*W,base=yb*H-1.02*k,pitch=42,prof=.05),
      dict(peca='cruz',alt=1.27*k,cx=.785*W,base=yb*H-.96*k,pitch=45,prof=.03),
      dict(peca='aparecida',alt=1.52*k,cx=.485*W,base=yb*H-.12*k,pitch=52,prof=.05),
      dict(peca='jesus',alt=.98*k,cx=.825*W,assento=.715)],W,H,yb*H)
    salva(g,D+'religiosos.jpg',94)
    print(len(os.listdir(D)))
