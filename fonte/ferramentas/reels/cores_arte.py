"""Etiquetas, cartao final e capa do reel das cores."""
from base import *
sys.path.insert(0,RAIZ+'/fonte/instagram')
import modelo; from modelo import *
from pathlib import Path
modelo.PRONTO=Path(TMP)
import json
C=json.load(open(RAIZ+'/fonte/dados/cores.json',encoding='utf-8'))['pla']; H={c['nome']:c for c in C}
ORD=['Preto','Lilás','Vermelho','Azul','Amarelo','Verde','Madeira','Branco']
na=lambda c:'na cor '+c.get('na',c['nome'].lower())
bola=lambda h,t:f'<span style="flex:none;width:{t}px;height:{t}px;border-radius:50%;background:{h};box-shadow:inset 0 0 0 3px rgba(58,42,50,.22),inset 0 -18px 30px -16px rgba(40,10,28,.34)"></span>'
et=lambda c:etq('Mulher com pássaro',na(c)).replace('</div></div>','</div>'+bola(c['hex'],124)+'</div>',1)
css='body{height:226px;width:1080px}.etq{top:0}'
v='body{width:1012px;height:1180px;background:#fff}.v{position:absolute;inset:0;background:#4E1A33;color:#fff;border-radius:20px;padding:84px 70px 0}.v h2{font:600 116px/.98 F;letter-spacing:-.03em}.v p{margin-top:24px;font:500 44px/1.32 D;color:#E9DDEE}.g{display:grid;grid-template-columns:repeat(5,1fr);gap:30px 0;justify-items:center;margin-top:62px}.v .zap{position:absolute;left:70px;right:70px;bottom:64px}'
def arte():
    asyncio.run(tira([(f'etq/cor-{i}.jpg',et(H[n])) for i,n in enumerate(ORD)]+[('etq/cor-fim.jpg',etq('Escolha no nosso site','E veja a peça se imprimir na sua cor')),('etq/cor-capa.jpg',etq('Que cor é a sua?','Fazemos na cor que você quiser'))],1080,226,css))
    asyncio.run(tira([('etq/cor-cartao.jpg','<div class="v"><h2>Que cor é a sua?</h2><p>Até quatro cores na mesma peça.</p><div class="g">'+''.join(bola(c['hex'],122) for c in C)+'</div>'+ZAP.replace('class="n"','class="n" style="background:#fff;color:#4E1A33"')+'</div>')],1012,1180,v))
