from modelo import *
P=[]
def post(n,*slides):
    for i,s in enumerate(slides,1): P.append((f'feed/{n}/{i}.jpg',s))
post('01-pecas-com-preco',
  peca('religiosos','Pronto para pedir','Cinco peças, de R$ 25 a R$ 40',seta=True),
  peca('presepio','Presépio','11 cm, branco. Uma peça só.',40),
  peca('aparecida','Aparecida porta-terço','17 cm, branca',40),
  peca('jesus-sentado','Jesus sentado','11 cm. Senta na beira da estante.',40),
  peca('cruz-espinhos','Cruz de mesa','18 cm, com coroa de espinhos',25),
  peca('organizador-controles-tv','Organizador','4 divisórias. Controles, lápis, ferramentas.',30),
  papel('lilas','<h2>Qual delas vai para a sua estante?</h2><p class="sub">Dá para fazer em outra cor ou tamanho.</p>'+ZAP,'Entrega em Sinop','Ou retirada com a gente'))
post('02-projeto-a-peca', comparar('Você vê antes','A gente só imprime com o seu ok'))
post('03-como-pedir',
  papel('vinho','<h2>Do seu pedido à peça na mão</h2><ol class="passos"><li><b>1</b><div><h3>Mande a ideia</h3><p>Foto, desenho, link ou só a explicação.</p></div></li><li><b>2</b><div><h3>Receba o preço e a prévia</h3><p>Em geral, em até 15 minutos.</p></div></li><li><b>3</b><div><h3>Dê o seu ok</h3><p>Sem ele, a impressão não começa.</p></div></li><li><b>4</b><div><h3>Receba ou retire</h3><p>Entrega em Sinop.</p></div></li></ol>','Como pedir a sua','Em quatro passos, pelo WhatsApp',True),
  comparar('Você vê antes','Uma prévia com as cores e o tamanho',True),
  papel('lilas','<h2>Mande o que tiver</h2><ul class="lista"><li>'+icone('camera')+'Uma foto, um print ou um desenho</li><li>'+icone('regua')+'O tamanho, mesmo que aproximado</li><li>'+icone('cores')+'A cor e a quantidade</li></ul>'+ZAP.replace('class="zap"','class="zap" style="margin-top:44px"'),'Só a ideia já serve','Pix, cartão ou como for melhor'))
post('04-escultura', peca('escultura','Mulher com pássaro','Sem pintura, direto da impressora',seta=True), peca('escultura-costas','De costas','Qual cor você faria?'))
post('05-chaveiro-com-logo', peca('chaveiros-logo','Chaveiro com a sua logo','Para a loja, o evento ou a turma',seta=True),
  papel('lilas','<h2>Quanto fica o lote</h2><p class="sub">Em duas cores, no Pix, já com a argola.</p><table class="tab"><thead><tr><th>Chaveiros</th><th>O lote</th><th>Cada um</th></tr></thead><tbody>__TAB__</tbody></table>','Do lote de 10 ao de 100','Mande a logo e receba o preço fechado',True),
  papel('vinho','<h2>Mande a sua logo</h2><p class="sub" style="color:#E9DDEE">Você vê a prévia antes de produzir.</p><ul class="lista lista--vinho"><li>'+icone('etiqueta')+'Logo, nome, data ou frase curta</li><li>'+icone('cores')+'Em até quatro cores</li><li>'+icone('check')+'Pronto para usar, já com a argola</li></ul>'+ZAP.replace('class="n"','class="n" style="background:#fff;color:#4E1A33"'),'Com a sua marca','A partir de 10, cada um sai mais barato'))
post('06-peca-de-reposicao', peca('peca-nova','Quebrou uma peça?','Fazemos outra',seta=True),
  papel('lilas','<h2>O que mandar</h2><ul class="lista"><li>'+icone('moeda')+'A peça com uma moeda do lado</li><li>'+icone('camera')+'O lugar onde ela encaixa</li><li>'+icone('regua')+'As medidas, se você tiver</li></ul>'+ZAP.replace('class="zap"','class="zap" style="margin-top:44px"'),'Puxador, tampa, presilha','E o que não se acha mais para comprar'))
post('07-dragao', peca('dragao','Dragão articulado','Mexe do focinho ao rabo'))
post('08-organizador', peca('organizador-controles-tv','Organizador','4 divisórias, em dois níveis',30), peca('porta-controles','Na sala','Cada controle no seu lugar'), peca('organizador','Na oficina','As ferramentas não acompanham'))
post('09-porta-cotonete', peca('porta-cotonete','Porta-cotonete e algodão','Para a bancada do banheiro'))
post('10-batata', peca('batata','Batata frita articulada','As batatas se mexem'))
post('11-caveira', peca('caveira','Caveira porta-joias','Para anel, brinco e moeda',seta=True), peca('caveira-lado','Aberta em cima','É ali que ficam as joias'))
post('12-dentinho', peca('dente','Porta-escova de dente','Guarda a escova e a pasta'))
post('13-suporte-de-controle', peca('suporte-controle','Suporte de controle','Duas cores na mesma impressão'))
post('14-organizador-de-pia', peca('organizador-pia','Organizador de pia','Para a esponja e o detergente',seta=True), peca('organizador-pia-tras','Cesto vazado','A água escorre e a bancada fica seca'))
post('15-suporte-onda', peca('onda-lado-com-controle','Suporte Onda','Para o seu controle de PS5',35), peca('onda-frente-com-controle','Com o seu nome','Até 13 letras, já no preço'), peca('onda-perfil-vazia','Uma peça só','Sem parafuso e sem cola'), peca('onda-frente-vazia','A plaquinha encaixa','Troque o nome quando quiser'))
if __name__=='__main__':
    pass
    import importlib.util
    sp=importlib.util.spec_from_file_location('b',FONTE/'build.py'); b=importlib.util.module_from_spec(sp); sp.loader.exec_module(b)
    c=lambda v:f'{v:.2f}'.replace('.',',')
    tab=''.join(f'<tr><th>{n}</th><td>R$ {a} a {z}</td><td>R$ {c(a/n)} a {c(z/n)}</td></tr>' for n,a,z in b.tabela_chaveiro())
    so=sys.argv[1:]
    asyncio.run(tira([(n,h.replace('__TAB__',tab)) for n,h in P if not so or any(s in n for s in so)])); print(len(P),'slides')
