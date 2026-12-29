"""Gera as fotos finais do site (4:5) e do Instagram (3:4) a partir das pecas ja tratadas."""
from pecas_cfg import *
import sys, time
IMG=os.path.join(B,'..','..','img','')
G=1600,2000; N=1200,1500
# arquivo final: (peca, tipo, prepara{}, cor, tamanho, monta{})
C={
'presepio':('presepio','branco',{},'lilas',G,dict(alt=.66,larg=.78,base=.83,pitch=42,prof=.05,zen=36,forca=.5)),
'aparecida':('aparecida','branco',{},'vinho',G,dict(alt=.76,larg=.70,base=.88,pitch=52,prof=.06,zen=34,forca=.5)),
'cruz-espinhos':('cruz','branco',dict(giro=-6.5),'uva',G,dict(alt=.74,larg=.78,base=.87,pitch=45,prof=.03,zen=34,forca=.5)),
'escultura':('escultura','preto',{},'creme',G,dict(alt=.78,larg=.82,base=.89,pitch=22,horizonte=.60,parede='lilas-claro',prof=.05,zen=40,forca=.5)),
'escultura-costas':('escultura-costas','preto',{},'creme',N,dict(alt=.76,larg=.82,base=.89,pitch=22,horizonte=.60,parede='lilas-claro',prof=.05,zen=40,forca=.5)),
'organizador-controles-tv':('controles-ar','cinza',{},'uva',N,dict(alt=.82,larg=.80,base=.89,cx=.5,pitch=14,horizonte=.70,parede='uva',prof=.05,zen=42,forca=.5)),
'porta-controles':('controles','cinza',{},'lilas-claro',N,dict(alt=.82,larg=.72,base=.89,pitch=24,horizonte=.48,parede='lilas-claro',prof=.10,zen=38,forca=.45)),
'salsicha':('salsicha','preto',{},'lilas-claro',N,dict(alt=.66,larg=.86,base=.80,pitch=28,horizonte=.36,parede='lilas-claro',prof=.12,zen=34,forca=.45)),
'salsicha-perfil':('salsicha-perfil','preto',{},'creme',N,dict(alt=.60,larg=.84,base=.76,pitch=18,horizonte=.44,parede='lilas-claro',prof=.08,zen=40,forca=.45)),
'porta-cotonete':('cotonete','branco',dict(sat=.55),'vinho',N,dict(alt=.60,larg=.86,base=.76,pitch=32,horizonte=.34,parede='vinho',prof=.12,zen=36,forca=.5)),
'organizador-pia':('pia','preto',{},'creme',N,dict(alt=.72,larg=.86,base=.87,pitch=28,horizonte=.42,parede='lilas-claro',prof=.14,zen=36,forca=.5)),
'organizador-pia-tras':('pia-tras','preto',{},'lilas-claro',N,dict(alt=.60,larg=.86,base=.78,pitch=22,horizonte=.40,parede='lilas-claro',prof=.12,zen=38,forca=.45)),
'dragao':('dragao','cor',{},'creme',N,dict(alt=.90,larg=.90,base=.95,pitch=80,deitado=True,forca=.42,contato=.42)),
'batata':('batata','cor',{},'lilas-claro',N,dict(alt=.74,larg=.74,base=.88,pitch=15,horizonte=.66,parede='lilas-claro',prof=.05,zen=40,forca=.5)),
'caveira':('caveira-frente','branco',{},'vinho',N,dict(alt=.70,larg=.80,base=.86,pitch=18,horizonte=.62,parede='vinho',prof=.05,zen=40,forca=.5)),
'caveira-lado':('caveira-lado','branco',{},'lilas',N,dict(alt=.64,larg=.84,base=.82,pitch=18,horizonte=.56,parede='lilas',prof=.06,zen=40,forca=.5)),
'dente':('dente','branco',{},'lilas',N,dict(alt=.68,larg=.76,base=.86,pitch=20,horizonte=.60,parede='lilas',prof=.08,zen=40,forca=.5)),
'suporte-controle':('suporte','cor',dict(giro=-5),'uva',N,dict(alt=.62,larg=.84,base=.78,pitch=20,horizonte=.50,parede='uva',prof=.10,zen=40,forca=.5)),
'vila':('vila','branco',{},'vinho',N,dict(alt=.82,larg=.88,base=.91,pitch=35,prof=.14,zen=34,forca=.5)),
'chaveiro-logo':('chaveiro','cor',dict(giro=6,mask=dict(maior=False)),'lilas',N,dict(alt=.5,larg=.82,base=.66,pitch=85,deitado=True,forca=.5,contato=.5)),
'puxador':('puxador','preto',dict(pts=((2,.06),(40,.16),(80,.30),(98.5,.62)),rd=0,mask=dict(encolhe=0)),'creme',N,dict(alt=.46,larg=.54,base=.74,pitch=22,horizonte=.42,parede='lilas-claro',prof=.06,zen=40,forca=.5)),
'organizador':('organizador','cinza',dict(pts=((2,.10),(40,.36),(80,.58),(98.5,.84)),sat=1.0),'creme',G,dict(alt=.80,larg=.93,cx=.535,base=.86,pitch=55,prof=.10,zen=32,forca=.45)),
'organizador-controles':('organizador-controles','preto',dict(giro=-5),'lilas-claro',N,dict(alt=.5,larg=.90,base=.62,pitch=10,deitado=True,forca=.45,contato=.4)),
'porta-controle-uso':('porta-controle-uso','branco',{},'creme',N,dict(alt=.80,larg=.82,cx=.515,base=.875,pitch=24,horizonte=.56,parede='lilas-claro',prof=.05,zen=40,forca=.5)),
'porta-controle-frente':('porta-controle-frente','branco',{},'creme',N,dict(alt=.5,larg=.90,base=.66,pitch=24,horizonte=.47,parede='lilas-claro',prof=.05,zen=40,forca=.5)),
'porta-controle-cima':('porta-controle-cima','branco',{},'creme',N,dict(alt=.5,larg=.90,base=.62,pitch=52,prof=.05,zen=34,forca=.45)),
'porta-controle-lado':('porta-controle-lado','branco',{},'creme',N,dict(alt=.72,larg=.7,cx=.47,base=.86,pitch=26,horizonte=.40,parede='lilas-claro',prof=.08,zen=34,forca=.45)),
'porta-controle-costas':('porta-controle-costas','branco',{},'creme',N,dict(alt=.5,larg=.90,base=.64,pitch=24,horizonte=.45,parede='lilas-claro',prof=.05,zen=40,forca=.5)),
'estojo':('estojo-correndo','cor',{},'creme',N,dict(alt=.84,larg=.88,base=.90,pitch=80,deitado=True,forca=.45,contato=.45)),
'estojo-aberto':('estojo-aberto','cor',{},'creme',N,dict(alt=.80,larg=.88,base=.72,pitch=80,deitado=True,forca=.45,contato=.45)),
'estojo-fechado':('estojo-fechado','cor',{},'lilas-claro',N,dict(alt=.80,larg=.84,base=.88,pitch=80,deitado=True,forca=.45,contato=.45)),
'estojo-frente':('estojo-frente','cor',{},'creme',N,dict(alt=.78,larg=.60,base=.88,pitch=62,prof=.05,zen=34,forca=.5)),
}
def vazio(cor,W,H,k):
    par=k.get('parede'); f=papel(W,H,CORES[cor],k.get('horizonte'),(.28,.18),parede=CORES[par] if par else None)
    return (lin2srgb(f).clip(0,1)*255+.5).astype(np.uint8)
def faz(nome):
    pc,tipo,pk,cor,(W,H),mk=C[nome]; f,m=pega(pc); salva(monta(f,m,cor,W,H,**dict(mk)),IMG+nome+'.jpg',90)
if __name__=='__main__':
    for n in (sys.argv[1:] or C): faz(n); print(n,flush=True)
