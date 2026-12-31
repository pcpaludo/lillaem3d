"""Prova do que mexe com dinheiro: cupom com limite, última peça, pagamento em dobro, aviso repetido e apagar dados. Roda pelo prova.sh."""
import os,sys
aqui=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(aqui,'prova_painel.py'),encoding='utf-8').read().split("print('painel fechado')")[0])
s,d,h=pede('POST','painel/entrar',{'senha':SENHA}); assert s==200,(s,d); C={'Cookie':h['Set-Cookie'].split(';')[0]}
def ficha(n): return next(p for p in painel('GET','pedidos?filtro=todos&busca='+n)[1]['pedidos'] if p['numero']==n)
def pagos(n): return [k for k,v in ctl('estado')['pagamentos'].items() if v['external_reference']==n]
def pagar(d): ctl('pagar',{'pedido':d['numero'],'status':'approved'}); aviso(pagos(d['numero'])[0]); return ficha(d['numero'])
print('cupom')
assert cupom(codigo='SOUM',valor=50,limite=1)[0]==200
a=novo([cruz()],cupom='SOUM'); s,d=criar([cruz()],cupom='SOUM'); ve('cupom de um uso preso no pedido que espera',s==422 and 'esgotou' in d['erro'],(s,d))
ir(a,'cancelado'); s,b=criar([cruz()],cupom='SOUM'); ve('cancelou, o cupom volta',s==201,(s,b)); pagar(b); ve('usou uma vez',usos('SOUM')==1,usos('SOUM')); s,d=criar([cruz()],cupom='SOUM'); ve('e acabou',s==422,(s,d))
assert cupom(codigo='ESTREIA',valor=50,primeira=True)[0]==200
T=fone(); a=novo([cruz()],tel=T,cupom='ESTREIA'); s,d=criar([cruz()],tel=T,cupom='ESTREIA'); ve('primeira compra não vale em dois pedidos',s==422 and 'outro pedido seu' in d['erro'],(s,d)); ve('sem o cupom, compra',criar([cruz()],tel=T)[0]==201); ve('outra pessoa usa',criar([cruz()],cupom='ESTREIA')[0]==201)
print('pagamento em dobro')
x=novo([cruz()]); pagar(x); p1=pagos(x['numero'])[0]; ctl('pagar',{'pedido':x['numero'],'status':'approved','novo':1,'valor':ficha(x['numero'])['total']/100}); p2=[k for k in pagos(x['numero']) if k!=p1][0]; aviso(p2); ve('o painel vê o segundo',bool(ficha(x['numero']).get('sobra')),ficha(x['numero']))
import urllib.request as U
def devolve(pid): U.build_opener(U.ProxyHandler({})).open(U.Request(f"http://127.0.0.1:{os.environ.get('MOCK','9911')}/v1/payments/{pid}",data=json.dumps({'status':'refunded'}).encode(),headers={'Authorization':'Bearer token-mp','Content-Type':'application/json'},method='PUT')).read(); return aviso(pid)
devolve(p2); f=ficha(x['numero']); ve('devolver o segundo não derruba o pedido',f['situacao']=='pago' and not f.get('sobra'),f); devolve(p1); ve('devolver o primeiro devolve o pedido',ficha(x['numero'])['situacao']=='devolvido',ficha(x['numero'])['situacao'])
print('cancelado')
y=novo([cruz()]); pagar(y); ir(y,'cancelado'); aviso(pagos(y['numero'])[0]); ve('aviso repetido não ressuscita',ficha(y['numero'])['situacao']=='cancelado',ficha(y['numero'])['situacao'])
z=novo([cruz()]); k=pagos(z['numero'])[0]; ir(z,'cancelado'); ve('cancelar no painel cancela o Pix',ctl('estado')['pagamentos'][k]['status']=='cancelled',ctl('estado')['pagamentos'][k])
print('apagar')
w=novo([cruz()]); pagar(w)
for p in ('producao','pronto','entregue'): ir(w,p)
s,d,_=pede('POST',f"pedido/avaliar?p={w['numero']}&c={w['chave']}",{'slug':CRUZ,'nota':5,'texto':'Chegou certinha'}); r1=s
s,d,_=painel('GET','avaliacoes'); antes=json.dumps(d); painel('POST','pedido',{'numero':w['numero'],'acao':'apagar'}); s,d,_=painel('GET','avaliacoes'); ve('apagar os dados leva a avaliação',r1 not in (200,201) or w['numero'] in antes and w['numero'] not in json.dumps(d),(r1,antes[:200],str(d)[:200])); ve('avaliou de verdade',r1 in (200,201),r1)
print(f'dinheiro: {ok} certos, {falha} errados'); sys.exit(1 if falha else 0)
