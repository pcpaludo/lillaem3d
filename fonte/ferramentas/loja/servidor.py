"""Prova o servidor da loja contra os serviços de mentira. uso: servidor.py http://localhost:8789"""
import sys,json,hmac,hashlib,time,urllib.request,urllib.error,random
B=sys.argv[1]; M=f"http://127.0.0.1:{__import__('os').environ.get('MOCK','9911')}/controle/"; SEG='segredo-do-aviso'; SENHA='senha-de-teste-123'
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def pede(met,url,corpo=None,h=None,cru=None):
    d=cru if cru is not None else (json.dumps(corpo).encode() if corpo is not None else None); hh={'Content-Type':'application/json','Origin':B,'CF-Connecting-IP':h.pop('_ip') if h and '_ip' in h else ip()} if d is not None or met=='POST' else {'CF-Connecting-IP':h.pop('_ip') if h and '_ip' in h else ip()}
    hh.update(h or {}); r=urllib.request.Request(url,data=d,headers=hh,method=met)
    try:
        with op.open(r,timeout=40) as x: t=x.read().decode(); return x.status,(json.loads(t) if t else None),dict(x.headers)
    except urllib.error.HTTPError as x: t=x.read().decode(); return x.code,(json.loads(t) if t.startswith('{') else t),dict(x.headers)
def ip(): return '.'.join(str(random.randint(1,250)) for _ in range(4))
def ctl(k,c=None): return pede('POST',M+k,c or {})[1]
ok=falha=0
def ve(nome,cond,extra=''):
    global ok,falha
    if cond: ok+=1
    else: falha+=1; print('  FALHOU:',nome,'|',str(extra)[:300])
CRUZ=lambda **k:{'slug':'cruz-florida-com-nome','nome':'MARIA','qtd':1,**k}
def pedido(itens=None,ent=None,cli=None,**k):
    return {'itens':itens or [CRUZ()],'pagamento':'pix','cliente':{'nome':'Maria de Exemplo','telefone':'65999991234','email':'maria@exemplo.com.br','cpf':'52998224725',**(cli or {})},'entrega':ent or {'tipo':'correios','id':'1','cep':'78005370','rua':'Rua X','numero':'10','bairro':'Centro'},**k}
def novo(**k):
    s,d,_=pede('POST',B+'/api/pedido',pedido(**k)); assert s==201,(s,d); return d
def ver(d): return pede('GET',f"{B}/api/pedido?p={d['numero']}&c={d['chave']}")[1]['pedido']
def aviso(pid,seg=SEG,tipo='payment',ts=None):
    ts=ts or str(int(time.time()*1000)); rid='req-'+str(random.random()); v=hmac.new(seg.encode(),f'id:{pid};request-id:{rid};ts:{ts};'.encode(),hashlib.sha256).hexdigest()
    return pede('POST',f'{B}/api/mercadopago?data.id={pid}&type={tipo}',{'action':'payment.updated','type':tipo,'data':{'id':str(pid)}},{'x-signature':f'ts={ts},v1={v}','x-request-id':rid,'Origin':''})
ctl('limpar')
print('preço e itens')
s,d,_=pede('POST',B+'/api/pedido',pedido(total=100)); ve('total errado recusado',s==409 and d['total']==3000+1271,(s,d))
for nome,it in {'peça que não existe':{'slug':'x','qtd':1},'qtd 0':CRUZ(qtd=0),'qtd negativa':CRUZ(qtd=-3),'qtd quebrada':CRUZ(qtd=1.5),'qtd 10':CRUZ(qtd=10),'sem nome':CRUZ(nome=''),'nome comprido':CRUZ(nome='ABCDEFGHIJKLM'),'nome com emoji':CRUZ(nome='ANA ❤'),'nome com tag':CRUZ(nome='<b>A</b>'),'kit que não existe':{'slug':'mini-jesus-com-ovelhinha','opcao':'99','qtd':1},'kit sem opção':{'slug':'mini-jesus-com-ovelhinha','qtd':1},'selo que não existe':{'slug':'porta-controle-de-parede','selos':['tv','ar','x'],'qtd':1},'selo faltando':{'slug':'porta-controle-de-parede','selos':['tv','ar'],'qtd':1},'proto':{'slug':'__proto__','qtd':1},'constructor':{'slug':'constructor','qtd':1},'selo proto':{'slug':'porta-controle-de-parede','selos':['constructor','ar','tv'],'qtd':1},'nulo':None}.items():
    s,d,_=pede('POST',B+'/api/pedido',pedido([it])); ve(nome,s==422,(s,d))
s,d,_=pede('POST',B+'/api/pedido',pedido([CRUZ(nome=str(i),qtd=4) for i in range(3)])); ve('soma das linhas passa do máximo',s==422,(s,d))
s,d,_=pede('POST',B+'/api/pedido',pedido([])); ve('sacola vazia vira o padrão do teste',s==201)
s,d,_=pede('POST',B+'/api/pedido',{**pedido(),'itens':[]}); ve('sacola vazia',s==422,(s,d))
d=novo(itens=[CRUZ(nome='  josé   d’ávila ')]); ve('nome arrumado',d['pedido']['itens'][0]['gravar']=="JOSÉ D'ÁVILA",d['pedido']['itens'])
d=novo(itens=[CRUZ(nome=None,liso=True),{'slug':'mini-jesus-com-ovelhinha','opcao':'5','qtd':2,'preco':1,'unitario':1}]); ve('preço do cliente ignorado',d['pedido']['subtotal']==3000+9980,d['pedido']['subtotal'])
print('cep e entrega')
for c,st in {'123':422,'':422,'99999999':404}.items(): s,d,_=pede('GET',B+'/api/cep?cep='+c); ve('cep '+c,s==st,(s,d))
ctl('falhar',{'viacep':1}); s,d,_=pede('GET',B+'/api/cep?cep=78005370'); ve('segundo serviço de CEP',s==200 and d['cidade']=='Cuiabá',(s,d))
ctl('falhar',{'viacep':1,'brasilapi':1}); s,d,_=pede('GET',B+'/api/cep?cep=78005370'); ve('os dois fora: só o estado',s==200 and d['uf']=='MT' and d['cidade']=='',(s,d)); s,d,_=pede('GET',B+'/api/cep?cep=78552412'); ve('os dois fora: Sinop pela faixa',s==200 and d['sinop'],(s,d)); ctl('falhar',{})
s,d,_=pede('POST',B+'/api/frete',{'cep':'78580000','itens':[CRUZ(qtd=2),{'slug':'suporte-de-controle-onda','liso':True,'qtd':1}]}); ve('frete da SuperFrete',s==200 and [o['preco'] for o in d['opcoes']]==[1271,1626] and not d['exemplo'],(s,d))
ch=[x for x in ctl('estado')['chamadas'] if x['p']=='/api/v0/calculator'][-1]; ve('caixa certa',ch['c']['package']=={'height':20,'width':20,'length':30,'weight':.409},ch['c']); ve('de Sinop',ch['c']['from']['postal_code']=='78550000',ch['c']); ve('se apresenta',ch['h']['ua'].startswith('Lilla em 3D'),ch['h'])
ctl('falhar',{'superfrete':1}); s,d,_=pede('POST',B+'/api/frete',{'cep':'01310100','itens':[CRUZ(qtd=3)]}); ve('frete fora do ar',s==503 and 'WhatsApp' in d['erro'],(s,d)); ctl('falhar',{})
s,d,_=pede('POST',B+'/api/pedido',pedido(ent={'tipo':'correios','id':'999','cep':'78005370','rua':'a','numero':'1','bairro':'b'})); ve('envio inventado',s==422,(s,d))
s,d,_=pede('POST',B+'/api/pedido',pedido(ent={'tipo':'sinop','id':'sinop','cep':'01310100','rua':'a','numero':'1','bairro':'b'})); ve('grátis de Sinop para São Paulo não passa',s==422,(s,d))
for f in ('rua','numero','bairro'): e={'tipo':'correios','id':'1','cep':'78005370','rua':'a','numero':'1','bairro':'b'}; e[f]=' '; s,d,_=pede('POST',B+'/api/pedido',pedido(ent=e)); ve('falta '+f,s==422 and d['campo']==f,(s,d))
d=novo(ent={'tipo':'retirar'},cli={'cpf':''}); ve('retirar sem CPF e sem frete',d['pedido']['total']==3000 and d['pedido']['entrega']['tipo']=='retirar',d)
d=novo(ent={'tipo':'sinop','id':'sinop','cep':'78552412','rua':'a','numero':'1','bairro':'b'},cli={'cpf':''}); ve('entrega em Sinop',d['pedido']['frete']==0 and d['pedido']['entrega']['endereco']['cidade']=='Sinop',d)
print('dados da pessoa')
for k,v in {'nome':'Maria','telefone':'123','email':'maria@','cpf':'11111111111'}.items(): s,d,_=pede('POST',B+'/api/pedido',pedido(cli={k:v})); ve(k+' ruim',s==422 and d['campo']==k,(s,d))
d=novo(cli={'telefone':'+55 (65) 99999-1234'}); ve('telefone com 55',d['pedido']['cliente']['telefone']=='65999991234',d['pedido']['cliente'])
ve('cpf não volta para a tela','52998224725' not in json.dumps(d) and '529.' not in json.dumps(d))
d=novo(recado='<img src=x onerror=alert(1)>\u0000 oi'*30); ve('recado cortado',len(d['pedido']['recado'])<=300)
print('segurança')
s,d,_=pede('POST',B+'/api/pedido',pedido(),{'Origin':'https://outro.com'}); ve('de outro site',s==403,(s,d))
s,d,_=pede('POST',B+'/api/pedido',None,None,cru=b'x'*30000); ve('corpo enorme',s==413,(s,d)); s,d,_=pede('POST',B+'/api/pedido',None,None,cru=b'{ruim'); ve('corpo estragado',s==400,(s,d)); s,d,_=pede('POST',B+'/api/pedido',None,None,cru=b'[1]'); ve('corpo lista',s==400,(s,d)); s,d,_=pede('POST',B+'/api/pedido',None,{'Content-Type':'text/plain'},cru=b'{}'); ve('tipo errado',s==415,(s,d))
s,d,h=pede('GET',B+'/api/nada'); ve('rota que não existe',s==404 and h.get('Cache-Control')=='no-store',(s,d,h)); s,d,_=pede('GET',B+'/api/frete'); ve('método errado',s==404)
a=novo(); s,d,_=pede('GET',f"{B}/api/pedido?p={a['numero']}&c=errada"); ve('chave errada',s==404,(s,d)); s,d,_=pede('POST',f"{B}/api/teste/pagar?p={a['numero']}&c={a['chave']}",{'estado':'aprovado'}); ve('simular com chave de verdade não existe',s==404,(s,d))
print('repetir não duplica')
rep='abcdefghij1234567890'; n0=len(ctl('estado')['pagamentos']); a=novo(repete=rep); b=novo(repete=rep); ve('mesmo pedido',a['numero']==b['numero'] and a['chave']==b['chave']); ve('um Pix só',len(ctl('estado')['pagamentos'])==n0+1)
print('pix')
a=novo(); p=a['pedido']; ve('código do Pix',p['pagamento']['copia'].startswith('000201') and p['pagamento']['qr'],p['pagamento']); ch=[x for x in ctl('estado')['chamadas'] if x['p']=='/v1/payments'][-1]; ve('valor do Pix',ch['c']['transaction_amount']==42.71 and ch['c']['external_reference']==a['numero'],ch['c']); ve('chave de repetição',ch['h']['idem']==a['numero']+'-pix-1',ch['h']); ve('vencimento com fuso',ch['c']['date_of_expiration'].endswith('-04:00'),ch['c']); ve('aviso vai para o site',ch['c']['notification_url']==B+'/api/mercadopago?source_news=webhooks',ch['c'])
pid=[k for k,v in ctl('estado')['pagamentos'].items() if v['external_reference']==a['numero']][0]
s,d,_=aviso(pid,'outro'); ve('assinatura falsa',s==401,(s,d)); s,d,_=aviso(pid); ve('aviso de pendente não paga',s==200 and ver(a)['situacao']=='aguardando')
ctl('pagar',{'pedido':a['numero'],'status':'approved'}); s,d,_=aviso(pid); v=ver(a); ve('aviso paga',v['situacao']=='pago' and v['pagamento']['estado']=='aprovado' and 'copia' not in v['pagamento'],v); aviso(pid); ve('aviso repetido não muda',len(ver(a)['historico'])==2,ver(a)['historico'])
ctl('pagar',{'pedido':a['numero'],'status':'approved','novo':1,'valor':42.71}); q=[k for k,v in ctl('estado')['pagamentos'].items() if v['external_reference']==a['numero'] and k!=pid][0]; aviso(q); SOBRA=a['numero']
a=novo(); ctl('pagar',{'pedido':a['numero'],'status':'approved'}); time.sleep(.2); ve('sem aviso, a página confere sozinha',ver(a)['situacao']=='pago'); PAGO=a
a=novo(); ctl('pagar',{'pedido':a['numero'],'status':'approved','valor':1.0}); v=ver(a); ve('pagou menos',v['situacao']=='aguardando' and v['pagamento']['estado']=='incompleto',v)
ctl('pagar',{'pedido':PAGO['numero'],'status':'refunded'}); r=[k for k,v in ctl('estado')['pagamentos'].items() if v['external_reference']==PAGO['numero']][0]; aviso(r); ve('estorno',ver(PAGO)['situacao']=='devolvido')
s,d,_=aviso('55555555555'); ve('pagamento de outro lugar',s==200,(s,d)); s,d,_=aviso('../../x'); ve('id estranho',s==200,(s,d)); s,d,_=aviso('123456',tipo='merchant_order'); ve('outro assunto',s==200)
ctl('falhar',{'pix':1}); a=novo(); ve('Mercado Pago fora: pedido guardado',a['pedido']['pagamento']['estado']=='erro',a['pedido']['pagamento']); ctl('falhar',{}); s,d,_=pede('POST',f"{B}/api/pedido/pagar?p={a['numero']}&c={a['chave']}",{'meio':'pix'}); ve('tentar de novo funciona',s==200 and d['pedido']['pagamento'].get('copia'),(s,d))
print('cartão')
a=novo(pagamento='cartao'); ve('link do cartão',a['pedido']['pagamento']['link'].startswith('https://www.mercadopago.com.br/'),a['pedido']['pagamento']); c=[x for x in ctl('estado')['chamadas'] if x['p']=='/checkout/preferences'][-1]['c']; ve('soma dos itens',round(sum(i['quantity']*i['unit_price'] for i in c['items']),2)==42.71,c['items']); ve('volta para o pedido',c['back_urls']['success'].startswith(f"{B}/pedido/?p={a['numero']}"),c['back_urls'])
ctl('pagar',{'pedido':a['numero'],'status':'rejected','tipo':'credit_card','valor':42.71}); ve('recusado',ver(a)['pagamento']['estado']=='recusado',ver(a)['pagamento'])
s,d,_=pede('POST',f"{B}/api/pedido/pagar?p={a['numero']}&c={a['chave']}",{'meio':'pix'}); ve('troca para Pix',d['pedido']['pagamento'].get('copia'),(s,d)); pid=[k for k,v in ctl('estado')['pagamentos'].items() if v['external_reference']==a['numero'] and v['payment_type_id']=='bank_transfer'][0]
s,d,_=pede('POST',f"{B}/api/pedido/pagar?p={a['numero']}&c={a['chave']}",{'meio':'cartao'}); ve('voltou para o cartão e cancelou o Pix',ctl('estado')['pagamentos'][pid]['status']=='cancelled' and d['pedido']['pagamento'].get('link'),ctl('estado')['pagamentos'][pid])
ctl('pagar',{'pedido':a['numero'],'status':'in_process','tipo':'credit_card','valor':42.71,'novo':1}); time.sleep(8.2); ve('em análise',ver(a)['pagamento']['estado']=='analise',ver(a)['pagamento'])
print('achar o pedido')
s,d,_=pede('POST',B+'/api/pedido/achar',{'numero':a['numero'].lower(),'telefone':'(65) 99999-1234'}); ve('acha',s==200 and d['chave']==a['chave'],(s,d)); s,d,_=pede('POST',B+'/api/pedido/achar',{'numero':a['numero'],'telefone':'65988887777'}); ve('telefone de outro',s==404); s,d,_=pede('POST',B+'/api/pedido/achar',{'numero':a['numero'],'telefone':'1'}); ve('telefone curto',s==404)
i=ip(); r=[pede('POST',B+'/api/pedido/achar',{'numero':'222222','telefone':'65988887777'},{'_ip':i})[0] for _ in range(12)]; ve('chute de número é barrado',r[-1]==429,r)
print('painel')
s,d,_=pede('GET',B+'/api/painel/pedidos'); ve('sem entrar',s==401,(s,d)); s,d,_=pede('POST',B+'/api/painel/pedido',{'numero':a['numero'],'acao':'situacao','para':'pago'}); ve('mexer sem entrar',s==401)
i=ip(); r=[pede('POST',B+'/api/painel/entrar',{'senha':'errada'+str(k)},{'_ip':i})[0] for k in range(8)]; ve('chute de senha',r[:6]==[401]*6 and r[-1]==429,r)
s,d,h=pede('POST',B+'/api/painel/entrar',{'senha':SENHA}); ck=h.get('Set-Cookie',''); ve('entra',s==200 and all(x in ck for x in ('HttpOnly','Secure','SameSite=Strict')),(s,ck)); C={'Cookie':ck.split(';')[0]}
s,d,_=pede('GET',B+'/api/painel/pedidos?filtro=todos',None,dict(C)); ve('lista',s==200 and d['pedidos'] and d['faltas']==['vendedor'],(s,d and d.get('faltas'))); ve('a chave do pedido não vai solta',all('chave' not in p for p in d['pedidos'])); ve('sobra aparece',any(p['numero']==SOBRA and p.get('sobra') for p in d['pedidos']))
val,sig=C['Cookie'].split('=',1)[1].split('.'); s,_,_=pede('GET',B+'/api/painel/pedidos',None,{'Cookie':f'lilla_painel={int(val)+99999999}.{sig}'}); ve('cookie esticado',s==401); s,_,_=pede('GET',B+'/api/painel/pedidos',None,{'Cookie':'lilla_painel=9999999999999.abc'}); ve('cookie inventado',s==401)
def mexe(n,**k): return pede('POST',B+'/api/painel/pedido',{'numero':n,**k},dict(C))
a=novo(); s,d,_=mexe(a['numero'],acao='situacao',para='enviado'); ve('não pula etapa',s==409,(s,d)); s,d,_=mexe(a['numero'],acao='situacao',para='pago'); ve('recebi por fora',s==200 and d['pedido']['pagamento']['meio']=='fora' and d['pedido']['sai'],(s,d)); mexe(a['numero'],acao='situacao',para='producao'); mexe(a['numero'],acao='situacao',para='pronto'); s,d,_=mexe(a['numero'],acao='situacao',para='enviado',rastreio='<x>'); ve('rastreio ruim',s==422,(s,d)); s,d,_=mexe(a['numero'],acao='situacao',para='enviado',rastreio='ab123456789br'); ve('postado',s==200 and d['pedido']['rastreio']=='AB123456789BR',(s,d)); ve('cliente vê o rastreio',ver(a)['rastreio']=='AB123456789BR')
s,d,_=mexe(a['numero'],acao='apagar'); ve('não apaga pedido aberto',s==409); mexe(a['numero'],acao='situacao',para='entregue'); s,d,_=mexe(a['numero'],acao='apagar'); t=json.dumps(d); ve('apaga os dados',s==200 and all(x not in t for x in ('Exemplo','65999991234','maria@','52998224725','Rua X')),t)
s,d,_=pede('GET',B+'/api/painel/pedidos?busca=Exemplo&filtro=x',None,dict(C)); ve('busca',s==200 and d['pedidos'],(s,)); s,d,_=pede('GET',B+"/api/painel/pedidos?busca=%25'%3B--",None,dict(C)); ve('busca com aspas',s==200 and not d['pedidos'],(s,d and len(d['pedidos'])))
s,d,h=pede('POST',B+'/api/painel/sair',{},dict(C)); ve('sai','Max-Age=0' in h.get('Set-Cookie',''))
print(f'{ok} certos, {falha} errados'); sys.exit(1 if falha else 0)
