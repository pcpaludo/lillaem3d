"""Prova o presente, a avaliação de quem comprou e o painel dela. uso: prova_presente.py http://localhost:8789"""
import sys,json,random,urllib.request,urllib.error
B=sys.argv[1]; SENHA='senha-de-teste-123'
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def ip(): return '.'.join(str(random.randint(1,250)) for _ in range(4))
def pede(met,url,corpo=None,h=None):
    d=json.dumps(corpo).encode() if corpo is not None else None; hh={'CF-Connecting-IP':ip(),**({'Content-Type':'application/json','Origin':B} if met=='POST' else {}),**(h or {})}
    r=urllib.request.Request(B+url,data=d,headers=hh,method=met)
    try:
        with op.open(r,timeout=40) as x: return x.status,json.loads(x.read().decode()),dict(x.headers)
    except urllib.error.HTTPError as x: t=x.read().decode(); return x.code,(json.loads(t) if t.startswith('{') else t),dict(x.headers)
ok=falha=0
def ve(nome,cond,extra=''):
    global ok,falha
    if cond: ok+=1
    else: falha+=1; print('  FALHOU:',nome,'|',str(extra)[:300])
CRUZ=lambda **k:{'slug':'cruz-florida-com-nome','nome':'MARIA','qtd':1,**k}; MINI={'slug':'mini-jesus-com-ovelhinha','opcao':'1','qtd':1}
def novo(nome='maria de Exemplo',**k):
    s,d,_=pede('POST','/api/pedido',{'itens':[CRUZ()],'pagamento':'pix','cliente':{'nome':nome,'telefone':'65999991234','email':'maria@exemplo.com.br'},'entrega':{'tipo':'retirar'},**k}); assert s==201,(s,d); return d
link=lambda d:f"p={d['numero']}&c={d['chave']}"
s,d,h=pede('POST','/api/painel/entrar',{'senha':SENHA}); C={'Cookie':h.get('Set-Cookie','').split(';')[0]}; ve('entra no painel',s==200,(s,d))
def mexe(d,para): s,r,_=pede('POST','/api/painel/pedido',{'numero':d['numero'],'acao':'situacao','para':para},dict(C)); assert s==200,(para,s,r); return r['pedido']
def entregar(d): return [mexe(d,x) for x in ('pago','pronto','entregue')][-1]
def avalia(d,**k): return pede('POST','/api/pedido/avaliar?'+link(d),{'slug':'cruz-florida-com-nome','nota':5,'texto':'Ficou linda.',**k})
def moderar(id,**k): return pede('POST','/api/painel/avaliacao',{'id':id,**k},dict(C))
def noSite(slug='cruz-florida-com-nome',mais=''): return pede('GET','/api/avaliacoes?peca='+slug+mais)
antes=noSite()[1]; antesMini=noSite('mini-jesus-com-ovelhinha')[1]

print('presente')
d=novo(); ve('sem marcar não vira presente','presente' not in d['pedido'],d['pedido'].get('presente')); total=d['pedido']['total']
d=novo(presente={'sim':True,'mensagem':'  Feliz\n\nNatal,\u0000\u200b  mãe! '}); ve('recado limpo',d['pedido']['presente']=={'sim':True,'mensagem':'Feliz Natal, mãe!'},d['pedido'].get('presente')); ve('presente não cobra',d['pedido']['total']==total,d['pedido']['total'])
d=novo(presente={'sim':True,'mensagem':'á'*300}); ve('recado cortado em 140',d['pedido']['presente']['mensagem']=='á'*140,len(d['pedido']['presente']['mensagem']))
d=novo(presente={'sim':True,'mensagem':'x'*139+'🎁🎁'}); ve('emoji não sai pela metade',d['pedido']['presente']['mensagem']=='x'*139+'🎁',d['pedido']['presente']['mensagem'][-4:])
d=novo(presente={'sim':True}); ve('sem recado é aceito',d['pedido']['presente']=={'sim':True,'mensagem':''},d['pedido'].get('presente'))
for nome,x in {'texto':'sim','lista':[1],'nulo':None,'sim em texto':{'sim':'true','mensagem':'x'},'falso':{'sim':False,'mensagem':'x'}}.items(): d=novo(presente=x); ve('presente estranho ('+nome+') é ignorado','presente' not in d['pedido'],d['pedido'].get('presente'))
d=novo(presente={'sim':True,'mensagem':{'a':1}}); ve('recado que não é texto',d['pedido']['presente']['mensagem']=='',d['pedido']['presente'])
d=novo(presente={'sim':True,'mensagem':'<b>oi</b>','extra':'x'}); ve('HTML fica como texto e nada a mais entra',d['pedido']['presente']=={'sim':True,'mensagem':'<b>oi</b>'},d['pedido']['presente'])
s,r,_=pede('GET','/api/painel/pedidos?filtro=todos&busca='+d['numero'],None,dict(C)); ve('o painel vê o recado',r['pedidos'][0]['presente']['mensagem']=='<b>oi</b>',r['pedidos'][:1])
mexe(d,'cancelado'); s,r,_=pede('POST','/api/painel/pedido',{'numero':d['numero'],'acao':'apagar'},dict(C)); ve('apagar os dados leva o recado do cartão',r['pedido']['presente']['mensagem']=='',r['pedido'].get('presente'))

print('avaliar')
a=novo(itens=[CRUZ(),CRUZ(nome='ANA'),MINI]); b=novo('João Silva')
s,r,_=avalia(a); ve('antes de pagar não avalia',s==409,(s,r)); mexe(a,'pago'); mexe(a,'pronto'); s,r,_=avalia(a); ve('antes da entrega não avalia',s==409,(s,r)); s,r,_=pede('GET','/api/pedido/avaliar?'+link(a)); ve('antes da entrega nem abre',s==409,(s,r))
mexe(a,'entregue'); s,r,_=pede('GET','/api/pedido/avaliar?'+link(a)); ve('uma por peça, sem repetir a cruz',s==200 and [x['slug'] for x in r['pecas']]==['cruz-florida-com-nome','mini-jesus-com-ovelhinha'] and all(x['minha'] is None for x in r['pecas']),(s,r))
s,r,_=pede('POST',f"/api/pedido/avaliar?p={a['numero']}&c={b['chave']}",{'slug':'cruz-florida-com-nome','nota':5}); ve('pedido de outro, com a chave errada',s==404,(s,r)); s,r,_=pede('POST','/api/pedido/avaliar?p='+a['numero'],{'slug':'cruz-florida-com-nome','nota':5}); ve('sem a chave',s==404,(s,r)); s,r,_=pede('GET',f"/api/pedido/avaliar?p={a['numero']}&c=x"); ve('ver com a chave errada',s==404,(s,r))
s,r,_=pede('POST','/api/pedido/avaliar?'+link(a),{'slug':'cruz-florida-com-nome','nota':5},{'Origin':'https://outro.com'}); ve('de outro site',s==403,(s,r))
for n in (0,6,-1,4.5,'5',None,True,[5]): s,r,_=avalia(a,nota=n); ve(f'nota {n!r} não passa',s==422 and r.get('campo')=='nota',(s,r))
for g in ('estojo-com-nome','__proto__','',None,'x|y'): s,r,_=avalia(a,slug=g); ve(f'peça {g!r} que não está no pedido',s==422,(s,r))
s,r,_=avalia(a,texto='a'*401); ve('texto de 401 letras',s==422 and r.get('campo')=='texto',(s,r))
s,r,_=avalia(a,nota=2,texto='  <img src=x onerror=alert(1)>\n\n veio\u0000 torta '); ve('avalia e fica esperando',s==201 and r['minha']['situacao']=='esperando' and r['minha']['texto']=='<img src=x onerror=alert(1)> veio torta',(s,r))
s,r,_=avalia(a,nota=5,texto='outra'); ve('duas vezes não',s==409,(s,r)); s,r,_=pede('GET','/api/pedido/avaliar?'+link(a)); ve('a primeira continua valendo',r['pecas'][0]['minha']['nota']==2 and r['pecas'][1]['minha'] is None,r)
s,r,_=avalia(a,slug='mini-jesus-com-ovelhinha',nota=5,texto=''); ve('a outra peça do pedido, só com a nota',s==201,(s,r))
entregar(b); s,r,_=avalia(b,nota=5,texto='a'*400); ve('outro pedido da mesma peça, com 400 letras',s==201 and len(r['minha']['texto'])==400,(s,r))

print('nada aparece antes de aprovar')
ve('site igual a antes',noSite()[1]==antes and noSite('mini-jesus-com-ovelhinha')[1]==antesMini,noSite()[1])
for met,u,c in (('GET','/api/painel/avaliacoes',None),('POST','/api/painel/avaliacao',{'id':'cruz-florida-com-nome|'+a['numero'],'acao':'aprovar'})): s,r,_=pede(met,u,c); ve('painel sem senha: '+u,s==401,(s,r))
s,r,_=pede('POST','/api/painel/avaliacao',{'id':'cruz-florida-com-nome|'+a['numero'],'acao':'aprovar'},{'Cookie':'lilla_painel=9999999999999.abc'}); ve('cookie inventado',s==401,(s,r))
s,r,_=pede('GET','/api/painel/avaliacoes',None,dict(C)); meu=[x for x in r['avaliacoes'] if x['pedido'] in (a['numero'],b['numero'])]; ve('o painel lista as três',s==200 and len(meu)==3 and r['contas']['esperando']>=3,(s,len(meu)))
A='cruz-florida-com-nome|'+a['numero']; BB='cruz-florida-com-nome|'+b['numero']
for i in ('','x','cruz-florida-com-nome|222222','../x|ABC234','cruz-florida-com-nome|'+a['numero']+'|x'): s,r,_=moderar(i,acao='aprovar'); ve(f'avaliação {i!r} não existe',s==404,(s,r))
s,r,_=moderar(A,acao='sumir'); ve('ação que não existe',s==400,(s,r))
s,r,_=moderar(A,acao='recusar'); ve('recusar pede motivo',s==422 and r.get('campo')=='motivo',(s,r)); s,r,_=moderar(A,acao='recusar',motivo='nota baixa'); ve('nota baixa não é motivo',s==422,(s,r)); s,r,_=moderar(A,acao='recusar',motivo='constructor'); ve('motivo inventado',s==422,(s,r))
s,r,_=moderar(A,acao='responder',resposta=' Refizemos\ne mandamos outra. '); ve('responder',s==200 and r['avaliacao']['resposta']=='Refizemos e mandamos outra.' and r['avaliacao']['situacao']=='esperando',(s,r)); s,r,_=moderar(A,acao='responder',resposta='r'*900); ve('resposta cortada',len(r['avaliacao']['resposta'])==400,r); moderar(A,acao='responder',resposta='Refizemos e mandamos outra.')
s,r,_=moderar(A,acao='aprovar'); ve('aprovar',s==200 and r['avaliacao']['situacao']=='aprovada',(s,r)); moderar(BB,acao='aprovar')

print('no site')
s,r,_=noSite(); ve('as duas aparecem',s==200 and r['total']==antes['total']+2,(s,r)); ve('média da conta certa',antes['total'] or r['media']==3.5,r['media'])
u=[x for x in r['lista'] if x['resposta']=='Refizemos e mandamos outra.']; ve('nota baixa aparece com a resposta',u and u[0]['nota']==2,r['lista']); ve('só primeiro nome, mês, nota, texto e resposta',all(set(x)=={'nome','mes','nota','texto','resposta'} for x in r['lista']) and u[0]['nome']=='Maria' and len(u[0]['mes'])==7,u)
t=json.dumps(r,ensure_ascii=False); ve('nenhum dado pessoal',all(x not in t for x in ('Exemplo','Silva','65999991234','maria@',a['numero'],b['numero'],a['chave'])),t)
s,r,_=noSite(mais='&limite=1'); ve('limite',len(r['lista'])==1 and r['mais'] is True,r); s,r,_=noSite(mais='&limite=9999&de=-5'); ve('limite exagerado',s==200 and len(r['lista'])<=20,(s,len(r['lista']))); s,r,_=noSite(mais='&limite=x&de=y'); ve('limite que não é número',s==200,(s,r))
s,r,_=noSite('estojo-com-nome'); ve('peça sem avaliação vem vazia',s==200 and r['total']==0 and r['media'] is None and r['lista']==[],r) if not r['total'] else None
for g in ('','%27%3B--','a|b','..%2Fx'): s,r,_=noSite(g); ve(f'peça {g!r}',s==422,(s,r))
s,r,_=moderar(BB,acao='recusar',motivo='pediu'); ve('tirar do site',s==200 and noSite()[1]['total']==antes['total']+1,(s,r)); s,r,_=pede('GET','/api/pedido/avaliar?'+link(b)); ve('quem escreveu fica sabendo',r['pecas'][0]['minha']['situacao']=='recusada',r)
s,r,_=moderar('mini-jesus-com-ovelhinha|'+a['numero'],acao='recusar',motivo='assunto'); ve('recusada não entra',s==200 and noSite('mini-jesus-com-ovelhinha')[1]==antesMini,(s,r))
moderar(A,acao='recusar',motivo='pediu'); s,r,_=pede('GET','/api/painel/avaliacoes',None,dict(C)); ve('o painel conta a nota baixa escondida',r['contas']['baixasEscondidas']>=1,r['contas']); ve('no fim o site volta ao que era',noSite()[1]==antes,noSite()[1])
c=novo(); entregar(c); pede('POST','/api/painel/pedido',{'numero':c['numero'],'acao':'apagar'},dict(C)); s,r,_=avalia(c); ve('pedido com os dados apagados não avalia',s==409,(s,r))
i=ip(); r=[pede('POST','/api/pedido/avaliar?p=222222&c=x',{'slug':'cruz-florida-com-nome','nota':5},{'CF-Connecting-IP':i})[0] for _ in range(23)]; ve('insistência é barrada',r[-1]==429,r)
print(f'{ok} certos, {falha} errados'); sys.exit(1 if falha else 0)
