import re,base64,os,shutil,zipfile,json
s=open('/home/claude/lilla/project/Main.dc.html',encoding='utf-8').read()
helm=re.search(r'<helmet>(.*?)</helmet>',s,re.S).group(1).strip()
body=s[s.index('</helmet>')+9:s.index('</x-dc>')].strip()
body=body.replace('{{accent}}','#7B5C9C')
assets={ # id -> (arquivo local, caminho no pacote, mime)
 '1aec1fffe4c003c49287f6027dd415bb':('ig/escultura.jpg','img/escultura.jpg','image/jpeg'),
 '117e2d8d42a730a68768b2c038f82fac':('ig/caveira.jpg','img/caveira.jpg','image/jpeg'),
 '593b0645ed09a4a6a4b05da51ad92795':('ig/controles.jpg','img/controles.jpg','image/jpeg'),
 '9f748512d98d7449a034dbe17667ef6f':('ig/cotonete.jpg','img/cotonete.jpg','image/jpeg'),
 '0dd914100280bfcd92e01a87cb8f49e5':('ig/suporte.jpg','img/suporte.jpg','image/jpeg'),
 '8775836f4fd3d80ebf1280b376219e58':('ig/pia.jpg','img/pia.jpg','image/jpeg'),
 '5d80a70fd4cb2fc72bbfb53b4e069a18':('ig/vila1.jpg','img/vila1.jpg','image/jpeg'),
 'efb81c5465d3bdf70439681070624cf7':('ig/vila2.jpg','img/vila2.jpg','image/jpeg'),
'batata00000000000000000000000000':('ig/batata.jpg','img/batata.jpg','image/jpeg'),
 'b97b083ebe3da249baccf74ede1ff152':('fonts/fraunces-latin-600.woff2','fonts/fraunces-latin-600.woff2','font/woff2'),
 'b081de3fead07494001a31c86dadbb1a':('fonts/dmsans-latin-var.woff','fonts/dmsans-latin-var.woff','font/woff'),
}
WA='https://wa.me/5566992096109?text=Ol%C3%A1!%20Vim%20pelo%20site%20da%20Lilla%20em%203D%20e%20quero%20um%20or%C3%A7amento.'
flower='<svg xmlns="http://www.w3.org/2000/svg" viewBox="78 78 244 244"><path d="M200 200C174 174 130 98 200 82L200 200ZM200 200C226 174 302 130 318 200L200 200ZM200 200C226 226 270 302 200 318L200 200ZM200 200C174 226 98 270 82 200L200 200Z" fill="#BEABC9"/><path d="M200 200C226 174 270 98 200 82L200 200ZM200 200C226 226 302 270 318 200L200 200ZM200 200C174 226 130 302 200 318L200 200ZM200 200C174 174 98 130 82 200L200 200Z" fill="#9479B0"/><circle cx="200" cy="200" r="13" fill="#4E1A33"/></svg>'
fab=f'''<a class="fab" id="fab" href="{WA}" aria-label="Pedir orçamento no WhatsApp" style="position: fixed; right: 16px; bottom: 16px; z-index: 10; display: inline-flex; align-items: center; gap: 10px; min-height: 52px; box-sizing: border-box; padding: 12px 20px; background: #4E1A33; color: #F7F0EB; font-family: 'DM Sans', 'Segoe UI', system-ui, sans-serif; font-weight: 600; font-size: 16px; text-decoration: none; border-radius: 999px; border: 2px solid #F7F0EB; box-shadow: 0 6px 18px rgba(78, 26, 51, 0.35)">
<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.2-5A8.5 8.5 0 1 1 21 11.5z"></path></svg>
Orçamento
</a>'''
desc='Lilla em 3D: impressão 3D sob medida em Sinop, MT. Você diz o que precisa e a gente imprime: utilidades, peças de reposição, presentes e decoração. Orçamento pelo WhatsApp.'
ld=json.dumps({"@context":"https://schema.org","@type":"LocalBusiness","name":"Lilla em 3D","url":"https://lillaem3d.com.br/","image":"https://lillaem3d.com.br/img/capa.jpg","description":desc,"telephone":"+55 66 99209-6109","areaServed":{"@type":"City","name":"Sinop"},"address":{"@type":"PostalAddress","addressLocality":"Sinop","addressRegion":"MT","addressCountry":"BR"},"sameAs":["https://instagram.com/lillaem3d"]},ensure_ascii=False)
js='''document.querySelectorAll('.mnav a').forEach(function(a){a.addEventListener('click',function(){var d=a.closest('details');if(d)d.removeAttribute('open')})});
(function(){if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){document.querySelectorAll('video[autoplay]').forEach(function(v){v.removeAttribute('autoplay');v.pause()})}})();(function(){var b=document.getElementById('fab');if(!b)return;var t,st={h:true,c:false};function up(){var off=st.h||st.c;b.classList.toggle('off',off);if(off)b.classList.remove('dim')}up();window.addEventListener('scroll',function(){if(st.h||st.c)return;b.classList.add('dim');clearTimeout(t);t=setTimeout(function(){b.classList.remove('dim')},500)},{passive:true});if('IntersectionObserver' in window){var c=document.getElementById('contato');if(c)new IntersectionObserver(function(e){st.c=e[0].isIntersecting;up()},{threshold:0.15}).observe(c);var h=document.getElementById('topo');if(h){new IntersectionObserver(function(e){st.h=e[0].isIntersecting;up()},{rootMargin:'0px 0px -55% 0px'}).observe(h)}else{st.h=false;up()}}else{st.h=false;up()}})();
(function(){var f=document.getElementById('pedido'),a=document.getElementById('pedido-enviar');if(!f||!a)return;
function v(n){var e=f.elements[n];return e?String(e.value||'').trim():''}
function up(){var l=['Olá! Vim pelo site da Lilla em 3D e quero um orçamento.'];
if(v('ideia'))l.push('O que preciso: '+v('ideia'));
if(v('tamanho')&&v('tamanho')!=='Não sei')l.push('Tamanho: '+v('tamanho'));
if(v('cor')&&v('cor')!=='Ainda não sei')l.push('Cor: '+v('cor'));
if(v('qtd')&&v('qtd')!=='1')l.push('Quantidade: '+v('qtd'));
if(v('prazo'))l.push('Pra quando: '+v('prazo'));
if(v('ref'))l.push('Referência: '+v('ref'));
if(v('nome'))l.push('Meu nome: '+v('nome'));
a.href='https://wa.me/5566992096109?text='+encodeURIComponent(l.join('\\n'));}
f.addEventListener('input',up);f.addEventListener('change',up);f.addEventListener('submit',function(e){e.preventDefault();up();});up();})();'''
def page(body,helm,icon):
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lilla em 3D | Impressão 3D em Sinop</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#F7F0EB">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="Lilla em 3D | Impressão 3D em Sinop">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="https://lillaem3d.com.br/">
<meta property="og:site_name" content="Lilla em 3D">
<meta property="og:image" content="https://lillaem3d.com.br/img/capa.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://lillaem3d.com.br/">
<link rel="icon" href="{icon}">
{helm}
<style>footer{{padding-bottom:72px}}.fab{{transition:opacity .25s ease,transform .25s ease}}.fab.dim{{opacity:.5}}.fab.off{{opacity:0;transform:translateY(16px);pointer-events:none}}@media (max-width:860px){{.fab{{min-height:44px !important;padding:8px 14px !important;font-size:14px !important;gap:6px !important;right:12px !important;bottom:12px !important}}.fab svg{{width:16px;height:16px}}}}@media (prefers-reduced-motion:reduce){{.fab{{transition:none}}}}</style>
<script type="application/ld+json">{ld}</script>
</head>
<body>
{body}
{fab}
<script>{js}</script>
</body>
</html>
'''
def swap(txt,mode):
    for i,(loc,rel,mime) in assets.items():
        if '/_blob/'+i not in txt: continue
        if mode=='inline': txt=txt.replace('/_blob/'+i,f'data:{mime};base64,'+base64.b64encode(open('/home/claude/'+loc,'rb').read()).decode())
        else: txt=txt.replace('/_blob/'+i,rel)
    assert '/_blob/' not in txt, re.findall(r'/_blob/\w+',txt)[:3]
    return txt
assert '{{' not in body
icon_data='data:image/svg+xml;base64,'+base64.b64encode(flower.encode()).decode()
h1=page(swap(body,'inline'),swap(helm,'inline'),icon_data)
os.makedirs('/home/claude/site',exist_ok=True)
open('/home/claude/site/index.html','w',encoding='utf-8').write(h1)
open('/home/claude/lilla-em-3d-site.html','w',encoding='utf-8').write(h1)
pk='/home/claude/pacote-site'
shutil.rmtree(pk,ignore_errors=True); os.makedirs(pk+'/img'); os.makedirs(pk+'/fonts')
for i,(loc,rel,mime) in assets.items():
    os.makedirs(os.path.dirname(pk+'/'+rel),exist_ok=True); shutil.copy('/home/claude/'+loc,pk+'/'+rel)
shutil.copy('/home/claude/fonts/Fraunces-OFL.txt',pk+'/fonts/Fraunces-OFL.txt'); shutil.copy('/usr/share/fonts/truetype/google-fonts/ofl/dmsans/OFL.txt',pk+'/fonts/DMSans-OFL.txt')
if os.path.exists('/home/claude/capa.jpg'): shutil.copy('/home/claude/capa.jpg',pk+'/img/capa.jpg')
open(pk+'/favicon.svg','w').write(flower)
open(pk+'/robots.txt','w').write('User-agent: *\nAllow: /\nSitemap: https://lillaem3d.com.br/sitemap.xml\n')
open(pk+'/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://lillaem3d.com.br/</loc></url></urlset>\n')
open(pk+'/index.html','w',encoding='utf-8').write(page(swap(body,'pkg'),swap(helm,'pkg'),'favicon.svg'))
z='/home/claude/lilla-em-3d-site.zip'
# Endereços curtos que levam ao WhatsApp com mensagem pronta (Cloudflare Pages lê o arquivo _redirects)
from urllib.parse import quote as _q
_wa='https://wa.me/5566992096109?text='
_red=[('/whatsapp','Olá! Vim pelo Instagram e quero fazer um orçamento.'),
      ('/zap','Olá! Vim pelo site da Lilla em 3D e quero fazer um orçamento.'),
      ('/cartao','Olá! Peguei o cartão da Lilla em 3D e quero fazer um orçamento.')]
open(pk+'/_redirects','w',encoding='utf-8').write(''.join(f"{a} {_wa}{_q(t, safe='')} 302\n" for a,t in _red))
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zf:
    for root,_,fs in os.walk(pk):
        for f in fs:
            fp=os.path.join(root,f); zf.write(fp,os.path.relpath(fp,pk))
print(len(h1),os.path.getsize(z),os.path.getsize(pk+'/index.html'))
