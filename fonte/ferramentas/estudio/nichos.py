"""Fotos quadradas dos vaos da estante da pagina inicial, com o fundo vazio de cada uma."""
from finais import *
N=800
Q={
'nicho-presepio':('presepio','lilas',dict(alt=.76,larg=.80,base=.90,pitch=42,prof=.05,zen=36,forca=.5)),
'nicho-organizador':('controles-ar','uva',dict(alt=.88,larg=.86,base=.93,pitch=14,horizonte=.74,parede='uva',prof=.05,zen=42,forca=.5)),
'nicho-aparecida':('aparecida','vinho',dict(alt=.88,larg=.80,base=.945,pitch=52,prof=.06,zen=34,forca=.5)),
'nicho-dragao':('dragao','creme',dict(alt=.92,larg=.90,base=.96,pitch=80,deitado=True,forca=.42,contato=.42)),
'nicho-batata':('batata','lilas-claro',dict(alt=.84,larg=.80,base=.93,pitch=15,horizonte=.72,parede='lilas-claro',prof=.05,zen=40,forca=.5)),
}
so=sys.argv[1:] # python3 nichos.py nicho-batata refaz só esse
for n,(pc,cor,k) in Q.items():
    if so and n not in so: continue
    f,m=pega(pc); salva(monta(f,m,cor,N,N,**dict(k)),IMG+n+'.jpg',90); salva(vazio(cor,320,320,k),IMG+n+'-vazio.jpg',88)
