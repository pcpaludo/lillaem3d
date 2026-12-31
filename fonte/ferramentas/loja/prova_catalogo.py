"""Prova o catálogo (Google e Meta), os dados estruturados e as etiquetas da peça que compra no site. Lê o que o build deixou em site/.
uso: prova_catalogo.py [http://localhost:8789]   com o endereço, confere também como o servidor entrega os arquivos"""
import csv,io,json,re,sys,urllib.request
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from xml.etree import ElementTree as ET
from PIL import Image
RAIZ=Path(__file__).resolve().parents[3]; S=RAIZ/'site'; D=RAIZ/'fonte'/'dados'; URL='https://lillaem3d.com.br'; G='{http://base.google.com/ns/1.0}'
LOJA=json.loads((D/'loja.json').read_text('utf-8')); PECAS={p['slug']:p for p in json.loads((D/'pecas.json').read_text('utf-8'))['itens']}
# Só desenho próprio entra no catálogo. Peça nova à venda: confira que o desenho é nosso e ponha o nome dela aqui.
NOSSAS={'mini-jesus-com-ovelhinha','cruz-florida-com-nome','suporte-de-controle-onda','porta-controle-de-parede','estojo-com-nome'}
CATEGORIAS={'5609','97','1505','636','3062'}
PROMO=re.compile(r'R\$|gr[áa]tis|promo[çc]|desconto|oferta|imperd[íi]vel|compre j[áa]|https?://|<[a-z/]',re.I)
ok=falha=0
def ve(nome,cond,extra=''):
    global ok,falha
    if cond: ok+=1
    else: falha+=1; print('  FALHOU:',nome,'|',str(extra)[:300])
def no_site(u):
    p=urlsplit(u).path; f=S/p.strip('/'); return u.startswith(URL+'/') and (f/'index.html' if p.endswith('/') else f).is_file()
def fim():
    print(f'catálogo: {ok} certas, {falha} erradas'); sys.exit(1 if falha else 0)
if LOJA['modo']=='desligada':
    ve('loja desligada não tem catálogo',not (S/'catalogo').exists()); ve('nem no _headers','/catalogo/' not in (S/'_headers').read_text('utf-8'))
    ve('nem botão Compartilhar',not any('data-compartilhar' in f.read_text('utf-8') for f in S.glob('pecas/*/index.html'))); fim()
vende={k:v for k,v in LOJA['produtos'].items() if not v.get('pausada')}
certo={(f"{s}-{o['id']}" if o['id'] else s):(s,o,v) for s,v in vende.items() for o in (v['opcoes']['lista'] if 'opcoes' in v else [{'id':'','nome':'','preco':v['preco'],'pecas':1}])}
ve('só peça de desenho próprio à venda',set(vende)<=NOSSAS,set(vende)-NOSSAS)
print('google.xml')
cru=(S/'catalogo/google.xml').read_text('utf-8'); raiz=ET.fromstring(cru); canal=raiz.find('channel'); xml=canal.findall('item')
ve('RSS 2.0',raiz.tag=='rss' and raiz.get('version')=='2.0'); ve('canal completo',all(canal.findtext(t) for t in ('title','link','description')))
ids=[i.findtext(G+'id') for i in xml]; ve('uma linha por peça e por kit, sem repetir',sorted(ids)==sorted(certo),ids)
ve('nenhuma peça de fora',not [s for s in PECAS if s not in vende and any(s in (i.findtext(G+'link')+i.findtext(G+'id')) for i in xml)])
for i in xml:
    t=lambda n:i.findtext(G+n) or ''; cod=t('id'); s,o,v=certo.get(cod,(None,None,None))
    if not s: continue
    ve(cod+': campos obrigatórios',all(t(n) for n in ('id','title','description','link','image_link','availability','price','brand','condition','identifier_exists','google_product_category','product_type')))
    ve(cod+': código até 50 letras',len(cod)<=50 and re.fullmatch(r'[a-z0-9-]+',cod)); ve(cod+': título',5<len(t('title'))<=150 and not PROMO.search(t('title')) and not t('title').isupper(),t('title'))
    ve(cod+': descrição sem propaganda, preço nem HTML',30<len(t('description'))<=5000 and not PROMO.search(t('description')),PROMO.search(t('description')))
    ve(cod+': preço de loja.json',t('price')==f"{o['preco']:.2f} BRL",(t('price'),o['preco'])); ve(cod+': disponível, nova, da marca, sem código de barras',(t('availability'),t('condition'),t('brand'),t('identifier_exists'))==('in_stock','new','Lilla em 3D','no'))
    ve(cod+': categoria conferida na lista do Google',t('google_product_category') in CATEGORIAS); ve(cod+': página existe',no_site(t('link')) and s in t('link'),t('link'))
    pagina=(S/'pecas'/s/'index.html').read_text('utf-8'); ve(cod+': a página vende',f'data-compra="{s}"' in pagina)
    if o['id']:
        ve(cod+': grupo e opção',t('item_group_id')==s and t('size')==o['nome']); ve(cod+': kit marcado pelo endereço',parse_qs(urlsplit(t('link')).query).get('opcao')==[o['id']] and f'name="opcao" value="{o["id"]}"' in pagina)
        ve(cod+': quantas vêm no kit',t('multipack')==(str(o['pecas']) if o['pecas']>1 else ''))
    else: ve(cod+': sem grupo',not t('item_group_id') and not t('multipack'))
    ve(cod+': prazo de loja.json',t('max_handling_time')==str(LOJA['prazo_pronta' if v.get('pronta') else 'prazo_encomenda'])); ve(cod+': cor escrita na peça',t('color') and all(c[:5] in PECAS[s]['material'].lower() for c in t('color').split('/')),t('color'))
    ve(cod+': não inventa frete',i.find(G+'shipping') is None)
    outras=[a.text for a in i.findall(G+'additional_image_link')]; ve(cod+': até 10 fotos a mais, sem repetir',len(outras)<=10 and t('image_link') not in outras and len(set(outras))==len(outras))
    for u in [t('image_link')]+outras:
        f=S/urlsplit(u).path.strip('/'); certa=no_site(u) and u.endswith('.jpg')
        if certa:
            with Image.open(f) as im: certa=im.format=='JPEG' and min(im.size)>=500 and f.stat().st_size<8e6
        ve(cod+': foto existe, JPG e grande',certa,u)
print('meta.csv')
linhas=(S/'catalogo/meta.csv').read_text('utf-8').splitlines(keepends=True); aviso=[l for l in linhas if l.startswith('#')]; tab=list(csv.DictReader(io.StringIO(''.join(l for l in linhas if not l.startswith('#')))))
ve('colunas obrigatórias',tab and {'id','title','description','availability','condition','price','link','image_link','brand'}<=set(tab[0])); ve('mesmas peças do Google',[r['id'] for r in tab]==ids)
for r,i in zip(tab,xml):
    ve(r['id']+': igual ao do Google',all(r[a]==(i.findtext(G+a) or '') for a in ('title','description','price','link','image_link','brand','item_group_id','google_product_category'))); ve(r['id']+': linha inteira',None not in r and None not in r.values(),r)
    ve(r['id']+': palavras da Meta',(r['availability'],r['condition'])==('in stock','new')); ve(r['id']+': fotos a mais',r['additional_image_link'].split(',')==[a.text for a in i.findall(G+'additional_image_link')])
print('teste ou de verdade')
cab=(S/'_headers').read_text('utf-8'); teste=LOJA['modo']=='teste'
ve('aviso de teste só em teste',(('LOJA EM TESTE' in cru)==teste) and bool(aviso)==teste); ve('fechado para robô só em teste',bool(re.search(r'^/catalogo/\*\n  X-Robots-Tag: noindex',cab,re.M))==teste)
print('dados estruturados e etiquetas')
def confere(cod,b,s,o,v):
    of=b.get('offers',{}); ve(cod+': Product com nome, foto e código',b.get('@type')=='Product' and b.get('name') and b.get('image') and b.get('sku')==cod); ve(cod+': fotos do Product existem',all(no_site(u) for u in b['image']))
    ve(cod+': Offer com preço certo',of.get('@type')=='Offer' and of.get('price')==f"{o['preco']:.2f}" and of.get('priceCurrency')=='BRL',of.get('price')); ve(cod+': endereço da oferta é o do catálogo',of.get('url')==next(i.findtext(G+'link') for i in xml if i.findtext(G+'id')==cod),of.get('url'))
    ve(cod+': disponível, nova e com quem vende',of.get('availability')=='https://schema.org/InStock' and of.get('itemCondition')=='https://schema.org/NewCondition' and of.get('seller',{}).get('@id')==URL+'/#negocio')
    d=of.get('hasMerchantReturnPolicy',{}); ve(cod+': devolução',(d.get('applicableCountry'),d.get('merchantReturnDays'),d.get('returnPolicyCategory','').split('/')[-1],d.get('returnFees','').split('/')[-1],d.get('returnMethod','').split('/')[-1])==('BR',7,'MerchantReturnFiniteReturnWindow','FreeReturn','ReturnByMail') and no_site(d.get('merchantReturnLink','')),d)
    e=of.get('shippingDetails',{}); h=e.get('deliveryTime',{}).get('handlingTime',{}); ve(cod+': prazo de preparo',e.get('shippingDestination',{}).get('addressCountry')=='BR' and (h.get('minValue'),h.get('maxValue'),h.get('unitCode'))==(0,LOJA['prazo_pronta' if v.get('pronta') else 'prazo_encomenda'],'DAY'),e); ve(cod+': sem frete nem prazo dos Correios inventado','shippingRate' not in e and 'transitTime' not in e.get('deliveryTime',{}))
for s,p in PECAS.items():
    arq=S/'pecas'/s/'index.html'
    if not arq.exists(): continue
    h=arq.read_text('utf-8'); blocos=[json.loads(b) for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>',h,re.S)]; grafo=[n for b in blocos for n in b['@graph']]; meta=dict(re.findall(r'<meta property="([^"]+)" content="([^"]*)"',h))
    prod=[n for n in grafo if n['@type'] in ('Product','ProductGroup')]; ve(s+': um produto por página',len(prod)==1); ve(s+': nota e avaliação só com avaliação de verdade','ratingValue' not in h or 'data-avaliacoes' in h); ve(s+': og product',meta.get('og:type')=='product'); ve(s+': botão Compartilhar',h.count('data-compartilhar')==1)
    if s not in vende: ve(s+': pelo WhatsApp, sem promessa de compra no site','hasMerchantReturnPolicy' not in h and 'data-compra=' not in h and 'product:retailer_item_id' not in h); continue
    v=vende[s]; b=prod[0]; meus=[(c,x) for c,x in certo.items() if x[0]==s]; ini=next(o for _,(_,o,_) in meus if o['id']==v.get('opcoes',{}).get('inicial',''))
    ve(s+': etiqueta de preço',meta.get('product:price:amount')==f"{ini['preco']:.2f}" and meta.get('product:price:currency')=='BRL',meta); ve(s+': etiqueta liga ao catálogo',meta.get('product:retailer_item_id') in ids and meta.get('product:availability')=='in stock'); ve(s+': descrição sem preço','R$' not in b['description'])
    if 'opcoes' in v:
        ve(s+': ProductGroup',b['@type']=='ProductGroup' and b['productGroupID']==s and b['variesBy']==['https://schema.org/size'] and 'offers' not in b); ve(s+': uma variante por kit',[x['sku'] for x in b['hasVariant']]==[c for c,_ in meus] and len({x['size'] for x in b['hasVariant']})==len(meus))
        for (c,x),n in zip(meus,b['hasVariant']): confere(c,n,*x)
    else: confere(s,b,*meus[0][1])
trocas=(S/'trocas-e-devolucoes/index.html').read_text('utf-8'); ve('a página de trocas diz o mesmo','7 dias corridos' in trocas and 'envio de volta é por nossa conta' in trocas and 'com o frete' in trocas)
print('páginas de entrada')
mapa=(S/'sitemap.xml').read_text('utf-8'); curtos={l.split()[0] for l in (S/'_redirects').read_text('utf-8').splitlines() if l.strip()}
ve('endereços próprios levam à página que já existe',{'/presentes-com-nome','/presentes-com-nome/','/lembrancinhas-religiosas','/lembrancinhas-religiosas/'}<=curtos)
for c,pede in {'presentes':('id="com-nome"','/pecas/cruz-florida-com-nome/','/pecas/estojo-com-nome/','/pecas/suporte-de-controle-onda/'),'religiosos':('id="lembrancinhas"','/pecas/mini-jesus-com-ovelhinha/?opcao=5','/pecas/cruz-florida-com-nome/')}.items():
    h=(S/c/'index.html').read_text('utf-8'); ve(c+': no sitemap',f'<loc>{URL}/{c}/</loc>' in mapa); ve(c+': a parte nova está lá',all(x in h or x.split('/')[2] not in vende for x in pede if x.startswith('/')) and pede[0] in h)
    ti,de=re.search(r'<title>(.*?)</title>',h)[1],re.search(r'<meta name="description" content="(.*?)">',h)[1]; ve(c+': título e descrição cabem na busca',len(ti)<=65 and 70<=len(de)<=165,(len(ti),len(de)))
    ruins=[u for u in re.findall(r'href="(/[^"#?]*)',h) if u not in curtos and not (S/u.strip('/')/'index.html' if u.endswith('/') else S/u.strip('/')).is_file()]; ve(c+': links internos existem',not ruins,ruins)
if len(sys.argv)>1:
    print('como o servidor entrega'); op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    for arq,tipo in (('google.xml','xml'),('meta.csv','csv')):
        with op.open(f'{sys.argv[1]}/catalogo/{arq}',timeout=20) as r: ve(arq+': tipo certo',r.status==200 and tipo in r.headers.get('Content-Type',''),r.headers.get('Content-Type')); ve(arq+': fechado para robô em teste',('noindex' in (r.headers.get('X-Robots-Tag') or ''))==teste,r.headers.get('X-Robots-Tag')); ve(arq+': inteiro',r.read()==(S/'catalogo'/arq).read_bytes())
fim()
