"""Prova o estoque, a pausa, os cupons e o resumo do painel. uso: prova_painel.py http://localhost:8789 (o mesmo servidor do servidor.py)"""
import sys,json,hmac,hashlib,os,time,datetime,urllib.request,urllib.error,random
from concurrent.futures import ThreadPoolExecutor
B=sys.argv[1]; M=f"http://127.0.0.1:{os.environ.get('MOCK','9911')}/controle/"; SEG='segredo-do-aviso'; SENHA='senha-de-teste-123'
op=urllib.request.build_opener(urllib.request.ProxyHandler({})); C={}
def ip(): return '.'.join(str(random.randint(1,250)) for _ in range(4))
def pede(met,url,corpo=None,h=None):
    h=dict(h or {}); hh={'CF-Connecting-IP':h.pop('_ip',None) or ip()}
    if met=='POST': hh.update({'Content-Type':'application/json','Origin':B})
    hh.update(h); r=urllib.request.Request(url if url.startswith('http') else B+'/api/'+url,data=json.dumps(corpo).encode() if met=='POST' else None,headers=hh,method=met)
    try:
        with op.open(r,timeout=60) as x: t=x.read().decode(); return x.status,(json.loads(t) if t else None),dict(x.headers)
    except urllib.error.HTTPError as x: t=x.read().decode(); return x.code,(json.loads(t) if t.startswith('{') else t),dict(x.headers)
def ctl(k,c=None): return pede('POST',M+k,c or {})[1]
ok=falha=0
def ve(nome,cond,extra=''):
    global ok,falha
    if cond: ok+=1
    else: falha+=1; print('  FALHOU:',nome,'|',str(extra)[:400])
JESUS='mini-jesus-com-ovelhinha'; CRUZ='cruz-florida-com-nome'
def jesus(opcao='1',qtd=1): return {'slug':JESUS,'opcao':opcao,'qtd':qtd}
def cruz(qtd=1): return {'slug':CRUZ,'liso':True,'qtd':qtd}
def fone(): return '6599'+''.join(str(random.randint(1,9)) for _ in range(7))
def criar(itens,tel=None,ent=None,**k):
    s,d,_=pede('POST','pedido',{'itens':itens,'pagamento':'pix','cliente':{'nome':'Maria de Exemplo','telefone':tel or fone(),'email':'maria@exemplo.com.br','cpf':'52998224725'},'entrega':ent or {'tipo':'retirar'},**k}); return s,d
def novo(itens,**k):
    s,d=criar(itens,**k); assert s==201,(s,d); return d
def painel(met,rota,corpo=None): return pede(met,'painel/'+rota,corpo,C)
def ir(d,para,**k): return painel('POST','pedido',{'numero':d['numero'],'acao':'situacao','para':para,**k})
def peca(slug,**k): return painel('POST','peca',{'slug':slug,**k})
def tem(slug=JESUS): return next(p for p in painel('GET','pecas')[1]['pecas'] if p['slug']==slug)['estoque']
def vitrine(): return pede('GET','vitrine')[1]
def cupom(**k): return painel('POST','cupom',{'acao':'criar','tipo':'por','valor':10,**k})
def usos(cod): return next(c for c in painel('GET','cupons')[1]['cupons'] if c['codigo']==cod)['usos']
def aviso(pid):
    ts=str(int(time.time()*1000)); rid='req-'+str(random.random()); v=hmac.new(SEG.encode(),f'id:{pid};request-id:{rid};ts:{ts};'.encode(),hashlib.sha256).hexdigest()
    return pede('POST',f'mercadopago?data.id={pid}&type=payment',{'type':'payment','data':{'id':str(pid)}},{'x-signature':f'ts={ts},v1={v}','x-request-id':rid,'Origin':''})
def pix(d): return [k for k,v in ctl('estado')['pagamentos'].items() if v['external_reference']==d['numero']][0]
def junto(*fs):
    with ThreadPoolExecutor(len(fs)) as e: return [f.result() for f in [e.submit(x) for x in fs]]

print('painel fechado')
for met,r in (('GET','pecas'),('POST','peca'),('GET','cupons'),('POST','cupom'),('GET','resumo'),('GET','planilha')): s,d,_=pede(met,'painel/'+r,{'slug':JESUS,'pausada':True,'acao':'criar','codigo':'ROUBO','valor':100} if met=='POST' else None); ve('sem senha: '+r,s==401 and 'pecas' not in d and 'cupons' not in d,(s,d))
s,d,h=pede('POST','painel/entrar',{'senha':SENHA}); assert s==200,(s,d); C={'Cookie':h['Set-Cookie'].split(';')[0]}
s,d,_=painel('GET','cupons'); ve('nasce sem cupom',s==200 and d['cupons']==[],(s,d)); ve('nasce sem nada pausado',vitrine()=={'pausadas':[],'restam':{}},vitrine()); s,d,_=painel('GET','pecas'); ve('todas sem controle',s==200 and len(d['pecas'])>=5 and all(p['estoque'] is None and not p['pausada'] for p in d['pecas']),(s,d))

print('estoque')
for o in [o for f in ('esperando','todos') for o in painel('GET','pedidos?filtro='+f)[1]['pedidos']]:
    if o['situacao']=='aguardando': ir(o,'cancelado')  # sobra das outras provas: pedido sem pagar segura peça
for nome,k,st in (('peça que não existe',{'slug':'x','pausada':True},404),('proto',{'slug':'__proto__','pausada':True},404),('sob encomenda não tem estoque',{'slug':CRUZ,'estoque':3},422),('estoque negativo',{'slug':JESUS,'estoque':-1},422),('estoque quebrado',{'slug':JESUS,'estoque':1.5},422),('estoque em texto',{'slug':JESUS,'estoque':'5'},422)): s,d,_=painel('POST','peca',k); ve(nome,s==st,(s,d))
s,d,_=peca(JESUS,estoque=12); ve('guarda 12',s==200 and tem()==12,(s,d)); ve('com 12, o site não conta',vitrine()['restam']=={},vitrine())
a=novo([jesus('3',2),jesus('1',1)]); ve('esperando pagar não baixa',tem()==12); ir(a,'pago'); ve('pago baixa as peças do kit',tem()==5,tem()); ve('restam 5 no site',vitrine()['restam']=={JESUS:5},vitrine())
ir(a,'producao'); ir(a,'pago'); ir(a,'producao'); ve('voltar para a fila não baixa de novo',tem()==5,tem())
s,d=criar([jesus('5',1),jesus('1',1)]); ve('recusa mais do que tem',s==422 and 'Restam 5' in d['erro'] and d['restam']==5,(s,d)); s,d=criar([jesus('5',2)]); ve('kit conta pelas peças',s==422,(s,d)); s,d=criar([jesus('5',1)]); ve('a conta certa passa',s==201,(s,d)); s2,d2=criar([jesus()]); ve('peça de pedido que espera pagamento fica segura',s2==422,(s2,d2)); ir(d,'cancelado'); s2,d2=criar([jesus()]); ve('cancelou, soltou',s2==201,(s2,d2)); ir(d2,'cancelado')
ir(a,'cancelado'); ve('cancelado volta',tem()==12,tem()); ir(a,'pago'); ve('reaberto baixa outra vez',tem()==5,tem()); ir(a,'cancelado'); ve('cancelado de novo volta',tem()==12,tem())
b=novo([jesus('3')]); ir(b,'cancelado'); ve('cancelado sem pagar não aumenta',tem()==12,tem())
c=novo([jesus('3')],repete='prova-painel-'+str(random.random())[2:14]); ctl('pagar',{'pedido':c['numero'],'status':'approved'}); r=junto(*[lambda: aviso(pix(c))]*6); ve('seis avisos do mesmo Pix baixam uma vez',tem()==9,(tem(),[x[0] for x in r])); ve('e repetir depois também não',aviso(pix(c))[0]==200 and tem()==9,tem())
ctl('pagar',{'pedido':c['numero'],'status':'refunded'}); junto(*[lambda: aviso(pix(c))]*4); ve('devolvido volta uma vez',tem()==12,tem())
T=fone(); peca(JESUS,estoque=1); x=novo([jesus()],tel=T); s,d=criar([jesus()]); ve('quem pede depois não leva a mesma peça',s==422 and 'esgotou' in d['erro'],(s,d)); y=novo([jesus()],tel=T); [ctl('pagar',{'pedido':z['numero'],'status':'approved'}) for z in (x,y)]; px,py=pix(x),pix(y); junto(lambda: aviso(px),lambda: aviso(py)); ve('dois pagam a última: o painel mostra que falta uma',tem()==-1,tem()); ve('e o site mostra esgotado',vitrine()['restam']=={JESUS:0},vitrine())
s,d=criar([jesus()]); ve('esgotado recusa',s==422 and 'esgotou' in d['erro'] and 'WhatsApp' in d['erro'],(s,d)); s,d=criar([cruz()]); ve('as outras continuam',s==201,(s,d))
s,d,_=peca(JESUS,estoque=None); ve('sem controle vende de novo',tem() is None and criar([jesus('5',9)])[0]==201); k=tem(); ir(x,'cancelado'); ve('devolver com o controle desligado não liga nada',tem() is None)
peca(CRUZ,pausada=True); s,d=criar([cruz()]); ve('pausada recusa',s==422 and 'WhatsApp' in d['erro'] and d['slug']==CRUZ,(s,d)); ve('pausada aparece no site',vitrine()=={'pausadas':[CRUZ],'restam':{}},vitrine()); peca(CRUZ,pausada=False); ve('volta à venda',criar([cruz()])[0]==201 and vitrine()['pausadas']==[])

print('cupom')
hoje=datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(hours=4); ontem=(hoje-datetime.timedelta(days=1)).strftime('%Y-%m-%d'); hoje=hoje.strftime('%Y-%m-%d')
for nome,k in {'código curto':{'codigo':'AB'},'código comprido':{'codigo':'A'*21},'código com sinal':{'codigo':'OI-10'},'código com tag':{'codigo':'<B>OI'},'0%':{'codigo':'OI10','valor':0},'101%':{'codigo':'OI10','valor':101},'% quebrada':{'codigo':'OI10','valor':9.5},'valor em texto':{'codigo':'OI10','valor':'10'},'mínimo negativo':{'codigo':'OI10','minimo':-1},'data que não existe':{'codigo':'OI10','ate':'2027-13-40'},'data que passou':{'codigo':'OI10','ate':ontem},'limite negativo':{'codigo':'OI10','limite':-1}}.items(): s,d,_=cupom(**k); ve(nome,s==422 and d['campo'],(s,d))
s,d,_=cupom(codigo=' oi 10 ',ate=hoje); ve('cria e arruma o código',s==200 and d['cupons'][0]['codigo']=='OI10' and d['cupons'][0]['estado']=='valendo',(s,d)); s,d,_=cupom(codigo='OI10'); ve('código repetido',s==409,(s,d))
def ver(cod,itens,**k): return pede('POST','cupom',{'codigo':cod,'itens':itens,**k})[:2]
s,d=ver('oi10',[cruz(2)]); ve('10% de R$ 60',s==200 and d=={'codigo':'OI10','desconto':600,'texto':'10% de desconto nas peças'},(s,d))
s,d=ver('NAOTEM',[cruz()]); ve('cupom que não existe',s==422 and d['campo']=='cupom',(s,d)); s,d=ver('__proto__',[cruz()]); ve('código estranho',s==422,(s,d)); s,d=ver('OI10',[]); ve('sacola vazia',s==422,(s,d)); s,d=ver(None,[cruz()]); ve('sem código',s==422,(s,d))
ent={'tipo':'correios','id':'1','cep':'78005370','rua':'Rua X','numero':'10','bairro':'Centro'}
s,d=criar([cruz(2)],ent=ent,cupom='oi10',total=6000-600+1271); p=d.get('pedido',d); ve('desconta das peças e não do frete',s==201 and (p['subtotal'],p['desconto'],p['frete'],p['total'],p['cupom'])==(6000,600,1271,6671,'OI10'),(s,d)); u=d
ve('o Pix sai com o desconto',ctl('estado')['pagamentos'][pix(d)]['transaction_amount']==66.71,ctl('estado')['pagamentos'][pix(d)])
s,d=criar([cruz(2)],ent=ent,cupom='oi10',total=7271); ve('total sem o desconto é recusado',s==409 and d['total']==6671 and d['desconto']==600,(s,d)); s,d=criar([cruz(2)],desconto=5000); ve('desconto mandado pelo navegador não vale',s==201 and d['pedido']['desconto']==0 and d['pedido']['total']==6000,(s,d)); s,d=criar([cruz()],cupom='NAOTEM'); ve('pedido com cupom inventado',s==422 and d['campo']=='cupom',(s,d))
ve('uso não conta antes de pagar',usos('OI10')==0); ir(u,'pago'); ir(u,'producao'); ir(u,'pago'); ve('uso conta uma vez',usos('OI10')==1,usos('OI10')); ir(u,'cancelado'); ve('cancelado devolve o uso',usos('OI10')==0,usos('OI10'))
s,d=criar([cruz(2)],ent=ent,cupom='oi10',pagamento='cartao'); c=[x for x in ctl('estado')['chamadas'] if x['p']=='/checkout/preferences'][-1]['c']; ve('o cartão cobra com o desconto',s==201 and round(sum(i['quantity']*i['unit_price'] for i in c['items']),2)==66.71,c['items'])
s,d,_=cupom(codigo='UMAVEZ',limite=1); z=novo([cruz()],cupom='UMAVEZ'); ir(z,'pago'); s,d=ver('UMAVEZ',[cruz()]); ve('limite de usos',s==422 and 'esgotou' in d['erro'],(s,d)); ve('limite no pedido também',criar([cruz()],cupom='UMAVEZ')[0]==422)
cupom(codigo='UMAVEZ2',limite=5); ve('código parecido não mistura os usos',usos('UMAVEZ2')==0 and ver('UMAVEZ2',[cruz()])[0]==200)
cupom(codigo='MIN50',tipo='reais',valor=1500,minimo=5000); s,d=ver('MIN50',[cruz()]); ve('abaixo do mínimo',s==422 and 'Faltam R$ 20' in d['erro'],(s,d)); s,d=ver('MIN50',[cruz(2)]); ve('acima do mínimo',s==200 and d['desconto']==1500 and d['texto']=='R$ 15 de desconto nas peças',(s,d))
cupom(codigo='GRANDE',tipo='reais',valor=9000); s,d=ver('GRANDE',[cruz()]); ve('desconto maior que o pedido para nas peças',s==200 and d['desconto']==3000,(s,d)); s,d=criar([cruz()],ent=ent,cupom='GRANDE'); ve('e a pessoa paga o frete',s==201 and d['pedido']['total']==1271 and d['pedido']['desconto']==3000,(s,d)); s,d=criar([cruz()],cupom='GRANDE'); ve('sem frete não abre pedido de R$ 0',s==422 and 'WhatsApp' in d['erro'],(s,d))
cupom(codigo='PRIMEIRA',primeira=True); t=fone(); s,d=criar([cruz()],tel=t,cupom='PRIMEIRA'); ve('primeira compra vale',s==201 and d['pedido']['desconto']==300,(s,d)); ir(d,'pago'); s,d=criar([cruz()],tel=t,cupom='PRIMEIRA'); ve('segunda não',s==422 and 'primeira compra' in d['erro'],(s,d)); ve('outra pessoa pode',criar([cruz()],cupom='PRIMEIRA')[0]==201); s,d=ver('PRIMEIRA',[cruz()],telefone=t); ve('a tela já avisa quem comprou antes',s==422,(s,d))
painel('POST','cupom',{'acao':'pausar','codigo':'OI10'}); ve('pausado não vale',ver('OI10',[cruz()])[0]==422); painel('POST','cupom',{'acao':'voltar','codigo':'OI10'}); ve('volta a valer',ver('OI10',[cruz()])[0]==200); painel('POST','cupom',{'acao':'apagar','codigo':'UMAVEZ'}); ve('apagado some',ver('UMAVEZ',[cruz()])[0]==422); cupom(codigo='UMAVEZ',limite=1); ve('criado de novo conta do zero',usos('UMAVEZ')==0 and ver('UMAVEZ',[cruz()])[0]==200); s,d,_=painel('POST','cupom',{'acao':'apagar','codigo':'NAOTEM'}); ve('apagar o que não existe',s==404)
i=ip(); r=[pede('POST','cupom',{'codigo':'CHUTE'+str(k),'itens':[cruz()]},{'_ip':i})[0] for k in range(62)]; ve('chute de cupom é barrado',r[:60]==[422]*60 and r[-1]==429,r)
s,d,_=pede('POST','cupom',{'codigo':'OI10','itens':[cruz()]},{'Origin':'https://outro.com'}); ve('cupom de outro site',s==403,(s,d))

print('resumo e planilha')
s,d,_=painel('GET','resumo'); antes=d; z=novo([jesus('3',2),cruz()],cupom='OI10',ent=ent); ir(z,'pago'); s,d,_=painel('GET','resumo'); ve('a venda entra no resumo',s==200 and [d[k]-antes[k] for k in ('vendas','subtotal','desconto','frete','total')]==[1,9980,998,1271,10253],(antes,d)); q=lambda x: next((p['pecas'] for p in x['pecas'] if p['slug']==JESUS),0); ve('kit conta pelas peças no resumo',q(d)-q(antes)==6,(q(antes),q(d))); ve('sem dado de ninguém','Exemplo' not in json.dumps(d)); novo([cruz()]); ve('sem pagar não entra',painel('GET','resumo')[1]['vendas']==d['vendas'])
s,d=criar([cruz()],recado='x'); pede('POST','pedido',{'itens':[cruz()],'pagamento':'pix','cliente':{'nome':'=HYPERLINK("http://x";"y") Silva','telefone':fone(),'email':'a@b.com.br'},'entrega':{'tipo':'retirar'}})
s,d,_=painel('GET','planilha'); t=d['texto']; l=t.split('\r\n'); ve('planilha com BOM e ponto e vírgula',s==200 and t.startswith('\ufeffPedido;Feito em;') and d['nome'].endswith('.csv'),t[:120]); ve('uma linha por pedido',len(l)==d['pedidos']+2,(len(l),d['pedidos'])); ve('sem CPF','52998224725' not in t and '529.982' not in t); ve('conta escrita por cliente não executa','\n=' not in t and ';=' not in t and "'=HYPERLINK" in t); x=next(k for k in l if k.startswith(z['numero'])); ve('dinheiro com vírgula','99,80' in x and '9,98' in x and '102,53' in x and 'OI10' in x,x)

for c in painel('GET','cupons')[1]['cupons']: painel('POST','cupom',{'acao':'apagar','codigo':c['codigo']})
ve('fica tudo como antes',painel('GET','cupons')[1]['cupons']==[] and vitrine()=={'pausadas':[],'restam':{}})
print(f'{ok} certos, {falha} errados'); sys.exit(1 if falha else 0)
