"""Prova o contador de visitas. uso: prova_medidor.py http://localhost:8789"""
import json,sys,urllib.request,urllib.error
B=sys.argv[1]; op=urllib.request.build_opener(urllib.request.ProxyHandler({})); certo=errado=0
def ch(m,c,corpo=None,cookie='',origem=B):
    h={'Origin':origem,'CF-Connecting-IP':'10.9.9.9'}
    if corpo is not None: h['Content-Type']='application/json'
    if cookie: h['Cookie']=cookie
    r=urllib.request.Request(B+'/api/'+c,data=None if corpo is None else json.dumps(corpo).encode(),headers=h,method=m)
    try:
        with op.open(r) as x: return x.status,json.loads(x.read() or b'{}'),x.headers
    except urllib.error.HTTPError as e: return e.code,json.loads(e.read() or b'{}'),e.headers
def ok(t,v):
    global certo,errado
    if v: certo+=1
    else: errado+=1; print('  ERRADO:',t)
ok('visita',ch('POST','ver',{'etapa':'visita','veio':'instagram'})[0]==200)
ok('origem inventada vira outros',ch('POST','ver',{'etapa':'visita','veio':'<script>'})[0]==200)
ok('peça que existe',ch('POST','ver',{'etapa':'peca','slug':'cruz-florida-com-nome'})[0]==200)
ok('peça que não existe não conta',ch('POST','ver',{'etapa':'peca','slug':'__proto__'})[0]==200)
ok('etapa falsa é recusada',ch('POST','ver',{'etapa':'pago'})[0]==400)
ok('de fora do site é recusado',ch('POST','ver',{'etapa':'visita'},origem='https://outro.com')[0]==403)
ok('sem senha não vê',ch('GET','painel/visitas')[0]==401)
s,_,h=ch('POST','painel/entrar',{'senha':'senha-de-teste-123'}); ck=(h['Set-Cookie'] or '').split(';')[0]
s,d,_=ch('GET','painel/visitas?dias=7',cookie=ck); e={x['id']:x['n'] for x in d.get('etapas',[])}; v={x['id']:x['n'] for x in d.get('veio',[])}
ok('somou as visitas',s==200 and e.get('visita',0)>=2 and v.get('instagram',0)>=1 and v.get('outros',0)>=1)
ok('só peça da loja aparece',[x['slug'] for x in d.get('pecas',[])]==['cruz-florida-com-nome'])
ok('sete dias',len(d.get('porDia',[]))==7)
ok('nada sobre a pessoa',not any(k in json.dumps(d) for k in ('10.9.9.9','telefone','email')))
print(f'medidor: {certo} certos, {errado} errados'); sys.exit(1 if errado else 0)
