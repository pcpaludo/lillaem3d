"""Prova o vaso e o chaveiro com nome comprados direto do simulador. uso: prova_medida.py http://localhost:8789"""
import sys,os,json,random,subprocess,urllib.request,urllib.error
from pathlib import Path
B=sys.argv[1]; M=f"http://127.0.0.1:{os.environ.get('MOCK','9911')}/controle/"; RAIZ=Path(__file__).resolve().parents[3]
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def pede(met,url,corpo=None,h=None):
    d=json.dumps(corpo).encode() if corpo is not None else None
    r=urllib.request.Request(url,data=d,method=met,headers={'Content-Type':'application/json','Origin':B,'CF-Connecting-IP':'.'.join(str(random.randint(1,250)) for _ in range(4)),**(h or {})})
    try:
        with op.open(r,timeout=40) as x: t=x.read().decode(); return x.status,(json.loads(t) if t else None),dict(x.headers)
    except urllib.error.HTTPError as x: t=x.read().decode(); return x.code,(json.loads(t) if t.startswith('{') else t),dict(x.headers)
ctl=lambda k,c=None: pede('POST',M+k,c or {})[1]
ok=falha=0
def ve(nome,cond,extra=''):
    global ok,falha
    if cond: ok+=1
    else: falha+=1; print('  FALHOU:',nome,'|',str(extra)[:400])
# as contas do próprio build, em Python: é outra escrita da mesma fórmula, e as duas têm que dar o mesmo preço
sys.path.insert(0,str(RAIZ/'fonte')); fonte=(RAIZ/'fonte'/'build.py').read_text(encoding='utf-8'); B_={'__file__':str(RAIZ/'fonte'/'build.py'),'__name__':'build'}; exec(compile(fonte[:fonte.index('def principal')],'build.py','exec'),B_)
MEDIDA=B_['LOJA'].get('sob_medida',{}); TABELA={n:z*100 for n,_,z in B_['tabela_chaveiro']()}
VASO=lambda forma='5-90-50-55-20',cor='lilas',qtd=1,**k:{'slug':'vaso-sob-medida','forma':forma,'cor':cor,'qtd':qtd,**k}
CHAV=lambda nome='Maria Clara',base='amarelo',letra='roxo',qtd=10,**k:{'slug':'chaveiro-com-nome','nome':nome,'base':base,'letra':letra,'qtd':qtd,**k}
frete=lambda *itens,cep='78005370': pede('POST',B+'/api/frete',{'cep':cep,'itens':list(itens)})
def pedido(itens,**k): return {'itens':itens,'pagamento':'pix','cliente':{'nome':'Maria de Exemplo','telefone':'65999991234','email':'maria@exemplo.com.br','cpf':'52998224725'},'entrega':{'tipo':'correios','id':'1','cep':'78005370','rua':'Rua X','numero':'10','bairro':'Centro'},**k}
pacote=lambda: [x for x in ctl('estado')['chamadas'] if x['p']=='/api/v0/calculator'][-1]['c']['package']
if not MEDIDA.get('vaso'): s,d,_=frete(VASO()); ve('vaso desligado não vende',s==422,(s,d))
if not MEDIDA.get('chaveiro'): s,d,_=frete(CHAV()); ve('chaveiro desligado não vende',s==422,(s,d))
if MEDIDA.get('vaso'):
    print('vaso: preço, limites e cor')
    random.seed(7); formas=['5-90-50-55-20','3-0-0-0-10','9-180-100-100-25','3-0-100-100-25','9-0-0-100-10']+['-'.join(map(str,(random.randint(3,9),random.randint(0,36)*5,random.randint(0,100),random.randint(0,100),random.randint(10,25)))) for _ in range(25)]
    for f in formas: s,d,_=frete(VASO(f),cep='78552412'); ve('mesmo preço do site '+f,s==200 and d['subtotal']==B_['preco_vaso'](*map(int,f.split('-')))*100,(s,d))
    for f in ('2-90-50-55-20','10-90-50-55-20','5-181-50-55-20','5-90-101-55-20','5-90-50-101-20','5-90-50-55-9','5-90-50-55-26','5-90-50-55-999','5-90-50-55','5-90-50-55-20-1','-5-90-50-55-20','5.5-90-50-55-20','x','',None,20,['5-90-50-55-20'],{'a':1}):
        s,d,_=frete(VASO(f)); ve(f'forma fora do limite {f}',s==422 and d.get('campo')=='forma',(s,d))
    for c in ('dourado','Lilás','',None,'__proto__','constructor',['lilas']): s,d,_=frete(VASO(cor=c)); ve(f'cor que não existe {c}',s==422 and d.get('campo')=='cor',(s,d))
    s,d,_=frete(VASO(preco=1,unitario=1,total=1,envio={'gramas':1,'volume':1},pecas=0)); ve('preço adulterado ignorado',s==200 and d['subtotal']==5000,(s,d)); ve('peso adulterado ignorado',pacote()['weight']>.3,pacote())
    s,d,_=pede('POST',B+'/api/pedido',pedido([VASO()],total=100)); ve('total adulterado recusado',s==409 and d['subtotal']==5000,(s,d))
    for q in (0,-1,1.5,10): s,d,_=frete(VASO(qtd=q)); ve(f'quantidade de vaso {q}',s==422,(s,d))
    s,d,_=frete(VASO(qtd=5),VASO(cor='rosa',qtd=5)); ve('soma dos vasos passa do máximo',s==422 and 'WhatsApp' in d['erro'],(s,d))
    print('vaso: caixa e frete')
    # cada consulta com um CEP diferente: a cotação igual fica guardada por 30 minutos e não chega no serviço de mentira
    frete(VASO('5-90-0-0-10')); p=pacote(); ve('vaso fino de 10 cm deitado na caixa de 20 x 15 x 10',(p['length'],p['width'],p['height'])==(20,15,10),p)
    frete(VASO('5-90-100-0-10')); p=pacote(); ve('vaso barrigudo de 10 cm na de 20 x 15 x 15',(p['length'],p['width'],p['height'])==(20,15,15),p)
    frete(VASO(),cep='01310100'); p=pacote(); ve('vaso de 20 cm deitado na de 30 x 20 x 20',(p['length'],p['width'],p['height'])==(30,20,20),p); ve('peso do vaso mais a caixa',.2<p['weight']<.45,p)
    frete(VASO('3-0-100-100-25')); p=pacote(); ve('vaso maior na de 40 x 30 x 30',(p['length'],p['width'],p['height'])==(40,30,30),p)
    s,d,_=frete(VASO('3-0-100-100-25',qtd=2)); ve('dois dos maiores não entram na caixa, nem pelo volume que sobra',s==422 and 'WhatsApp' in d['erro'],(s,d))
    s,d,_=frete(VASO(qtd=4)); ve('quatro de 20 cm entram na maior',s==200 and pacote()['length']==40,(s,d,pacote()))
    s,d,_=frete(VASO('3-0-100-100-25',qtd=9),cep='78552412'); ve('em Sinop não depende de caixa',s==200,(s,d))
    s,d,_=frete(VASO(),{'slug':'cruz-florida-com-nome','nome':'MARIA','qtd':1}); ve('vaso com cruz',s==200 and pacote()['length']==30,(s,d,pacote()))
    js="""import {LOJA} from './fonte/servidor/dados.js';import {conferirItens,escolherCaixa} from './fonte/servidor/precos.js';LOJA.caixas.splice(2);
const l=conferirItens([{slug:'vaso-sob-medida',forma:'5-90-50-55-20',cor:'lilas',qtd:1}]).linhas;try{escolherCaixa(l);console.log('passou')}catch(e){console.log(e.status,e.message)}"""
    r=subprocess.run(['node','--input-type=module','-e',js],cwd=RAIZ,capture_output=True,text=True).stdout; ve('sem caixa cadastrada que sirva, manda para o WhatsApp',r.startswith('422') and 'WhatsApp' in r and 'maior' in r,r)
if MEDIDA.get('chaveiro'):
    print('chaveiro: nome, cor e quantidade')
    for q,z in TABELA.items(): s,d,_=frete(CHAV(qtd=q)); ve(f'{q} chaveiros pela tabela',s==200 and d['subtotal']==z,(s,d,z))
    ve('100 chaveiros: peso',pacote()['weight']>=.7,pacote())
    for q in (0,1,9,11,12,99,101,10.5,-10,'x',None): s,d,_=frete(CHAV(qtd=q)); ve(f'quantidade {q}',s==422,(s,d))
    s,d,_=frete(CHAV(qtd=9)); ve('abaixo do mínimo diz qual é',s==422 and 'mínimo' in d['erro'] and '10' in d['erro'],(s,d))
    s,d,_=frete(CHAV(qtd=100),CHAV('Ana',qtd=10)); ve('mais de 100 no pedido vai para o WhatsApp',s==422 and 'WhatsApp' in d['erro'],(s,d))
    for n in ('Ana ❤','<b>A</b>','ana@casa','Ana/Bia','Ana #1','"Ana"','ABCDEFGHIJKLMNOPQ','','   ',None): s,d,_=frete(CHAV(n)); ve(f'nome {n}',s==422 and d.get('campo')=='nome',(s,d))
    for k in ({'base':'dourado'},{'letra':'x'},{'base':None},{'letra':'__proto__'}): s,d,_=frete(CHAV(**k)); ve(f'cor do chaveiro {k}',s==422 and d.get('campo')=='cor',(s,d))
    s,d,_=frete(CHAV(preco=1,unitario=1)); ve('preço do chaveiro adulterado ignorado',s==200 and d['subtotal']==TABELA[10],(s,d))
if MEDIDA.get('vaso') and MEDIDA.get('chaveiro'):
    print('pedido e painel')
    s,d,_=pede('POST',B+'/api/pedido',pedido([VASO('4-100-50-55-20','azul-claro',2),CHAV('  José   d’Ávila ','azul-claro','branco',25)],pagamento='cartao')); ve('pedido criado',s==201,(s,d))
    v,c=d['pedido']['itens']; ve('vaso no pedido',v['opcao']=={'id':'4-100-50-55-20-azul-claro','nome':'20 cm de altura, azul-claro'} and v['link']=='https://lillaem3d.com.br/vaso/#4-100-50-55-20-azul-claro' and v['total']==2*v['unitario'],v)
    ve('chaveiro no pedido',c['gravar']=="José d'Ávila" and c['opcao']['id']=='azul-claro/branco' and c['total']==TABELA[25] and c['unitario']*25==c['total'],c)
    pre=[x for x in ctl('estado')['chamadas'] if x['p']=='/checkout/preferences'][-1]['c']['items']; ve('conta do cartão fecha com o total',round(sum(i['quantity']*i['unit_price'] for i in pre)*100)==d['pedido']['total'],pre)
    s,_,h=pede('POST',B+'/api/painel/entrar',{'senha':'senha-de-teste-123'}); biscoito=(h.get('Set-Cookie') or h.get('set-cookie') or '').split(';')[0]
    s,l,_=pede('GET',B+'/api/painel/pedidos?filtro=esperando',None,{'Cookie':biscoito}); p=[x for x in l['pedidos'] if x['numero']==d['numero']][0] if s==200 else {}; ve('painel leva o link da forma',p and p['itens'][0]['link'].endswith('/vaso/#4-100-50-55-20-azul-claro') and 'https://lillaem3d.com.br/vaso/#4-100' in p['texto'][0] and 'José' in p['texto'][1],p or l)
print(f'medida: {ok} certos, {falha} errados'); sys.exit(1 if falha else 0)
