from modelo import *
css='body{width:1080px;height:1920px}.c{position:absolute;inset:0;display:grid;place-items:center}.c svg{width:360px;height:360px;stroke-width:1.55}'
D=[('precos','etiqueta','#CDBADD','#4E1A33'),('religiosos',None,'#4E1A33','#F7F0EB'),('como-pedir','mensagem','#76559A','#fff'),('reposicao','chave','#F0E3D6','#4E1A33'),('entrega','local','#4E1A33','#CDBADD')]
cruz='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3h4v5h5v4h-5v9h-4v-9H5V8h5z"/></svg>'
S='body{width:1080px;height:1920px}.vao{top:250px;height:1180px}.etq{top:1430px}.marca{position:absolute;left:48px;top:112px;display:flex;align-items:center;gap:22px;font:600 54px/1 F;letter-spacing:-.02em}.marca .chip{width:92px;height:92px}.marca .chip svg{width:68px}'
M=f'<div class="marca"><span class="chip">{flor}</span>Lilla em 3D</div>'
lin=lambda f,n,p:f'<li><img src="{foto(f)}"><span>{n}</span><b>R$ {p}</b></li>'
precos='<div class="vao" style="background:#fff;height:1240px"><ul class="pl">'+lin('presepio','Presépio',40)+lin('aparecida','Aparecida<br>porta-terço',40)+lin('jesus-sentado','Jesus sentado',40)+lin('organizador-controles-tv','Organizador',30)+lin('cruz-espinhos','Cruz de mesa',25)+'</ul></div>'
PL='.pl li{display:grid;grid-template-columns:216px 1fr auto;align-items:center;gap:34px;height:248px;padding:16px 40px 16px 16px;border-bottom:3px solid #EFE7F4;font:600 48px/1.12 D}.pl img{width:216px;height:216px;object-fit:cover;object-position:50% 45%;border-radius:18px}.pl b{font:700 64px/1 D;white-space:nowrap}'
T=[('precos',M+precos+'<div class="etq" style="top:1490px"><div><h1>Peças com preço</h1><p>Feitas em Sinop. Outras no link da bio.</p></div></div>'),
('religiosos',M+peca('religiosos','Religiosos','Presépio, Aparecida, Jesus e cruz')),
('como-pedir',M+papel('vinho','<h2>Do seu pedido à peça na mão</h2><ol class="passos"><li><b>1</b><div><h3>Mande a ideia</h3><p>Foto, desenho, link ou só a explicação.</p></div></li><li><b>2</b><div><h3>Receba o preço e a prévia</h3><p>Em geral, em até 15 minutos.</p></div></li><li><b>3</b><div><h3>Dê o seu ok</h3><p>Sem ele, a impressão não começa.</p></div></li><li><b>4</b><div><h3>Receba ou retire</h3><p>Entrega em Sinop.</p></div></li></ol>','Como pedir','(66) 99209-6109')),
('reposicao',M+peca('puxador','Quebrou uma peça?','Mande a foto com uma moeda do lado')),
('entrega',M+papel('lilas','<h2>Entrega em Sinop ou retirada</h2><ul class="lista"><li>'+icone('local')+'Em Sinop, a gente leva ou você retira</li><li>'+icone('moeda')+'Pix, cartão ou como for melhor</li><li>'+icone('calendario')+'O prazo vai junto com o preço</li></ul>','Fora de Sinop','Chame para a gente ver junto')),
('natal-presepio',M+peca('presepio','Presépio','11 cm, branco. Feito em Sinop.',40)),
('sua-ideia',M+'<div class="vao" style="background:#EFE7F4;border:6px dashed #A98CB0;box-shadow:none"><div class="papel" style="align-items:center;text-align:center;padding-top:120px"><h2>O que você colocaria aqui?</h2><p class="sub">Conte a sua ideia</p></div></div>'+etq('A sua ideia','Este lugar está guardado para ela').replace('</div></div>','</div><div class="preco"><small>R$</small>?</div></div>',1))]
if __name__=='__main__':
    asyncio.run(tira([(f'destaques/{n}.jpg',f'<div class="c" style="background:{bg};color:{fg}">{icone(i) if i else cruz}</div>') for n,i,bg,fg in D],1080,1920,css))
    asyncio.run(tira([(f'stories/{n}.jpg',h) for n,h in T],1080,1920,S+PL))
