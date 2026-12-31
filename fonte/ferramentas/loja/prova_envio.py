"""Prova os avisos (celular e e-mail) e a etiqueta contra os serviços de mentira. uso: prova_envio.py http://localhost:8841"""
import sys,json,os,time,random,threading,subprocess,urllib.request,urllib.error
B=sys.argv[1]; M=f"http://127.0.0.1:{os.environ.get('MOCK','9911')}/controle/"; SENHA='senha-de-teste-123'
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
ip=lambda: '.'.join(str(random.randint(1,250)) for _ in range(4))
def pede(met,url,corpo=None,h=None):
    d=json.dumps(corpo).encode() if corpo is not None else None; hh={'CF-Connecting-IP':ip(),**({'Content-Type':'application/json','Origin':B} if d is not None else {}),**(h or {})}
    try:
        with op.open(urllib.request.Request(url,data=d,headers=hh,method=met),timeout=40) as x: t=x.read().decode(); return x.status,json.loads(t),dict(x.headers)
    except urllib.error.HTTPError as x: t=x.read().decode(); return x.code,(json.loads(t) if t.startswith('{') else t),dict(x.headers)
ctl=lambda k,c=None: pede('POST',M+k,c or {})[1]
ok=falha=0
def ve(nome,cond,extra=''):
    global ok,falha
    if cond: ok+=1
    else: falha+=1; print('  FALHOU:',nome,'|',str(extra)[:400])
def pedido(**k):
    s,d,_=pede('POST',B+'/api/pedido',{'itens':[{'slug':'cruz-florida-com-nome','nome':'VALENTINA','qtd':2},{'slug':'mini-jesus-com-ovelhinha','opcao':'3','qtd':1}],'pagamento':'pix','cliente':{'nome':'Marisa <b>Prova</b>','telefone':'65999991234','email':'marisa@cliente.test','cpf':'52998224725'},'entrega':{'tipo':'correios','id':'2','cep':'78005370','rua':'Rua das Provas','numero':'10','complemento':'casa 2','bairro':'Centro'},**k}); assert s==201,(s,d); return d
ver=lambda d: pede('GET',f"{B}/api/pedido?p={d['numero']}&c={d['chave']}")[1]['pedido']
def pagar(d): ctl('pagar',{'pedido':d['numero'],'status':'approved'}); time.sleep(.2); return ver(d)
chamadas=lambda fim: [x for x in ctl('estado')['chamadas'] if x['m']=='POST' and x['p'].endswith(fim)]
dele=lambda fim,d: [x for x in chamadas(fim) if d['numero'] in json.dumps(x,ensure_ascii=False)]
NTFY='/ntfy/canal-de-prova-da-lilla-1234'; EMAIL='/resend/emails'; CART='/api/v0/cart'; PESSOAL=['Marisa','Prova','65999991234','marisa@','52998224725','Rua das Provas','78005370','VALENTINA','Cuiab']
ctl('limpar')
s,_,h=pede('POST',B+'/api/painel/entrar',{'senha':SENHA}); C={'Cookie':h.get('Set-Cookie','').split(';')[0]}
mexe=lambda n,**k: pede('POST',B+'/api/painel/pedido',{'numero':n,**k},dict(C))
etq=lambda n,h=None,**k: pede('POST',B+'/api/painel/etiqueta',{'numero':n,**k},dict(C if h is None else h))
le=lambda n: pede('GET',B+'/api/painel/etiqueta?p='+n,None,dict(C))[1]['etiqueta']

print('avisos')
a=pedido(); ve('pedido sem pagar não avisa',not dele(NTFY,a) and not dele(EMAIL,a)); v=pagar(a); ve('pagou',v['situacao']=='pago',v)
n=dele(NTFY,a); ve('um aviso no celular',len(n)==1,n); t=json.dumps(n,ensure_ascii=False)
ve('o aviso diz número, peças e valor',all(x in t for x in (a['numero'],'2 x Cruz florida com nome','Kit com 3','R$ 111,16')),t); ve('o aviso não leva dado pessoal',not [x for x in PESSOAL if x in t],[x for x in PESSOAL if x in t]); ve('a chave do pedido não vai no aviso',a['chave'] not in t)
e=dele(EMAIL,a); para={x['c']['to'][0]:x for x in e}; ve('um e-mail para cada um',len(e)==2 and set(para)=={'marisa@cliente.test','donos@prova.test'},[x['c']['to'] for x in e])
t=json.dumps(para['donos@prova.test']['c'],ensure_ascii=False); ve('e-mail dos donos sem dado pessoal',not [x for x in PESSOAL if x in t] and a['chave'] not in t,t)
c=para['marisa@cliente.test']; ve('e-mail do cliente completo',all(x in c['c']['text'] for x in (a['numero'],'VALENTINA','wa.me/55',f"/pedido/?p={a['numero']}&c={a['chave']}")) and c['c']['subject'].startswith('Teste: Pagamento confirmado'),c['c']); ve('nome com tag não vira HTML','<b>Prova' not in c['c']['html'] and '52998224725' not in json.dumps(c['c'])); ve('repetição segura no Resend',c['h']['idem'] and c['h']['ua'],c['h'])
for x in range(3): ver(a)
mexe(a['numero'],acao='situacao',para='producao'); mexe(a['numero'],acao='situacao',para='pago'); mexe(a['numero'],acao='situacao',para='producao'); ve('voltar para a fila não repete o aviso',len(dele(NTFY,a))==1 and len(dele(EMAIL,a))==2,(len(dele(NTFY,a)),len(dele(EMAIL,a))))
mexe(a['numero'],acao='situacao',para='pronto'); ve('pronto não manda e-mail',len(dele(EMAIL,a))==2); mexe(a['numero'],acao='situacao',para='enviado',rastreio='AB123456789BR'); e=dele(EMAIL,a); ve('e-mail de enviado com rastreio',len(e)==3 and 'AB123456789BR' in e[-1]['c']['text'] and e[-1]['c']['to']==['marisa@cliente.test'],e[-1]['c'])
mexe(a['numero'],acao='situacao',para='entregue'); mexe(a['numero'],acao='situacao',para='enviado'); mexe(a['numero'],acao='situacao',para='entregue'); e=dele(EMAIL,a); ve('e-mail de entregue, uma vez só',len(e)==4 and 'entregue' in e[-1]['c']['subject'],[x['c']['subject'] for x in e])
ctl('falhar',{'ntfy':1,'resend':1}); b=pedido(); v=pagar(b); ve('aviso com erro não derruba o pedido',v['situacao']=='pago',v)
ctl('falhar',{'ntfy':'lento','resend':'lento'}); b=pedido(); ctl('pagar',{'pedido':b['numero'],'status':'approved'}); t0=time.time(); v=ver(b); d=time.time()-t0; ve('aviso lento: pago em até 6 segundos',v['situacao']=='pago' and d<6,(v['situacao'],round(d,1))); ctl('falhar',{})
s,d,_=pede('GET',B+'/api/painel/avisos'); ve('estado dos avisos pede senha',s==401,(s,d)); s,d,_=pede('GET',B+'/api/painel/avisos',None,dict(C)); ve('estado dos avisos',d=={'celular':'ligado','cliente':'ligado','donos':'ligado'},(s,d))

print('etiqueta')
a=pedido(); s,d,_=etq(a['numero']); ve('sem pagar não prepara',s==409 and not dele(CART,a),(s,d)); pagar(a)
s,d,_=etq(a['numero'],{}); ve('painel sem senha recusa',s==401,(s,d)); s,d,_=pede('GET',B+'/api/painel/etiqueta?p='+a['numero']); ve('ler sem senha recusa',s==401,(s,d)); ve('nada foi criado',not dele(CART,a))
s,d,_=etq('222222'); ve('pedido que não existe',s==404,(s,d)); x=le(a['numero']); ve('pronta para preparar',x['estado']=='nova' and x['pode'] and not x['faltas'],x)
r=[]; f=[threading.Thread(target=lambda: r.append(etq(a['numero']))) for _ in range(5)]; [x.start() for x in f]; [x.join() for x in f]; k=dele(CART,a); ve('cinco cliques juntos, um envio só',len(k)==1 and 200 in [x[0] for x in r],([x[0] for x in r],len(k)))
s,d,_=etq(a['numero'],denovo=True); ve('de novo devolve o mesmo envio',s==200 and d['etiqueta']['estado']=='pronta' and d['etiqueta']['id'].startswith('SF') and len(dele(CART,a))==1,(s,d))
c=k[0]['c']; ve('destinatário',c['to']['name']=='Marisa <b>Prova</b>' and c['to']['document']=='52998224725' and c['to']['postal_code']=='78005370' and c['to']['city']=='Cuiabá' and c['to']['number']=='10',c['to']); ve('remetente do ambiente',c['from']['document']=='52998224725' and c['from']['postal_code']=='78550000' and c['from']['phone']=='66999990000',c['from'])
ve('serviço e caixa',c['service']==2 and c['volumes']==chamadas('/calculator')[-1]['c']['package']=={'height':15,'width':15,'length':20,'weight':.249} and c['options']['non_commercial'] is True,c); ve('conteúdo declarado, sem o nome gravado',round(sum(i['quantity']*i['unitary_value'] for i in c['products']),2)==94.9 and 'VALENTINA' not in json.dumps(c),c['products']); ve('se apresenta e usa a chave',k[0]['h']['ua'].startswith('Lilla em 3D') and k[0]['h']['auth']=='Bearer token-frete',k[0]['h'])
ve('nada foi pago na SuperFrete',not chamadas('/api/v0/checkout')); ve('cliente não vê a etiqueta','SF9' not in json.dumps(ver(a)))
b=pedido(); pagar(b); ctl('falhar',{'carrinho':422}); s,d,_=etq(b['numero']); ve('recusa mostra o motivo',s==502 and 'documento recusado' in d['erro'],(s,d)); ctl('falhar',{}); s,d,_=etq(b['numero']); ve('depois da recusa tenta de novo',s==200 and d['etiqueta']['id'],(s,d)); ve('pedido segue pago',ver(b)['situacao']=='pago')
b=pedido(); pagar(b); ctl('falhar',{'carrinho':1}); s,d,_=etq(b['numero']); ve('sem resposta vira dúvida',s==502 and 'Procure' in d['erro'] and le(b['numero'])['estado']=='duvida',(s,d)); ctl('falhar',{}); n0=len(dele(CART,b)); s,d,_=etq(b['numero']); ve('em dúvida não cria sozinho',s==409 and len(dele(CART,b))==n0,(s,d)); s,d,_=etq(b['numero'],denovo=True); ve('só cria de novo quando a pessoa confirma',s==200 and len(dele(CART,b))==n0+1,(s,d))
b=pedido(entrega={'tipo':'retirar'}); pagar(b); s,d,_=etq(b['numero']); ve('retirada não tem etiqueta',s==409,(s,d))
print('sem chave')
AVISOS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../servidor/extras/avisos.js')
JS="""const m = await import(process.argv[1]); let foi = []; globalThis.fetch = async (u) => { foi.push(String(u)); return new Response('{}'); }; console.error = () => {};
const roda = async (env, mais = {}) => { foi = []; const n = {}; await m.aoMudar('aguardando', { numero: 'AB2C3D', chave: 'x', modo: 'teste', situacao: 'pago', total: 3000, itens: [{ qtd: 1, nome: 'Cruz' }], entrega: { tipo: 'retirar', ate: '2027-01-08' }, cliente: { nome: 'Ana Lima', email: 'ana@cliente.test' }, pagamento: {}, ...mais }, { env, site: 'https://x.test', guarda: { somar: async (c) => (n[c] = (n[c] || 0) + 1) } }); return foi.length; };
const E = { RESEND_API_KEY: 'k', EMAIL_DE: 'Lilla <a@b.test>', MP_ACCESS_TOKEN: 'k' }, falso = { pagamento: { simulado: true } };
console.log(JSON.stringify({ nada: await roda({}), curto: await roda({ AVISO_CANAL: 'lilla-pedidos' }), estranho: await roda({ AVISO_CANAL: 'canal/com/barra/comprido' }), bom: await roda({ AVISO_CANAL: 'lilla-pedidos-7f3k9q2m' }), semDe: await roda({ RESEND_API_KEY: 'k' }), cliente: await roda(E), falso: await roda(E, falso), semMp: await roda({ ...E, MP_ACCESS_TOKEN: '' }), falsoDono: await roda({ ...E, EMAIL_DONOS: 'ana@cliente.test' }, falso) }));"""
r=subprocess.run(['node','--input-type=module','-e',JS,'file://'+os.path.abspath(AVISOS)],capture_output=True,text=True); q=json.loads(r.stdout or '{}')
ve('sem chave nada sai',q.get('nada')==0 and q.get('semDe')==0,(q,r.stderr[-300:])); ve('canal curto ou estranho é recusado',q.get('curto')==0 and q.get('estranho')==0 and q.get('bom')==1,q); ve('pagamento de mentira só escreve para os donos',q.get('cliente')==1 and q.get('falso')==0 and q.get('semMp')==0 and q.get('falsoDono')==2,q)
print(f'{ok} certos, {falha} errados'); sys.exit(1 if falha else 0)
