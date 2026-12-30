"""Pagina para o Paulo ver e aprovar os proximos posts. O texto sai direto do legendas.md, igual ao que vai ser publicado."""
import re,os,html,shutil,subprocess,sys
from PIL import Image
I=os.path.dirname(os.path.abspath(__file__))+'/'; O=(sys.argv[1] if len(sys.argv)>1 else '/tmp/proximos').rstrip('/')+'/'; os.makedirs(O,exist_ok=True)
L=open(I+'legendas.md').read()
def texto(titulo):
    i=L.index(titulo); a=L.index('```\n',i)+4; return L[a:L.index('\n```',a)]
def fotos(p,n): 
    out=[]
    for k in range(1,n+1):
        im=Image.open(f'{I}pronto/feed/{p}/{k}.jpg').convert('RGB'); im.thumbnail((810,1080)); s=f'{p[:2]}-{k}.jpg'; im.save(O+s,quality=86); out.append(s)
    return out
def video(v,capa,s):
    shutil.copy(I+f'pronto/reels/{v}.mp4',O+s+'.mp4'); im=Image.open(I+f'pronto/reels/{capa}.jpg').convert('RGB'); im.thumbnail((720,1280)); im.save(O+s+'.jpg',quality=86); return s
P=[('Terça, 29/12','Mini Jesus com ovelhinha','no ar',('f',fotos('16-mini-jesus',4)),'### 16. Mini Jesus',''),
   ('Sábado, 2/1','Vídeo: a mesma peça em outra cor','',('v',video('outra-cor','capa-outra-cor','v-cor')),'## 11. Reel',''),
   ('Segunda, 4/1','Volta às aulas','',('f',fotos('19-volta-as-aulas',1)),'### 19. Volta','Este vai sem preço. Se quiser pôr, minha sugestão é R$ 45 o kit.'),
   ('Quarta, 6/1','Porta-controle','',('f',fotos('17-porta-controle',4)),'### 17. Porta-controle',''),
   ('Sexta, 8/1','Vídeo da cruz com nome','',('v',video('cruz-com-nome','capa-cruz-com-nome','v-cruz')),'### 20. Reel',''),
   ('Domingo, 10/1','Estojo com nome','',('f',fotos('18-estojo',3)),'### 18. Estojo','')]
def midia(m,t):
    if m[0]=='v': return f'<video controls playsinline loop preload="none" poster="{m[1]}.jpg" aria-label="{html.escape(t)}"><source src="{m[1]}.mp4" type="video/mp4"></video>'
    im=''.join(f'<img src="{s}" alt="{html.escape(t)}, foto {k}" loading="{"eager" if s.startswith("16") else "lazy"}">' for k,s in enumerate(m[1],1))
    n=len(m[1]); return f'<div class="fila" tabindex="0" role="group" aria-label="{n} foto{"s" if n>1 else ""}, arraste para o lado">{im}</div>'+(f'<p class="conta">{n} fotos, arraste para o lado</p>' if n>1 else '')
def leg(t):
    t=html.escape(t); return re.sub(r'((?:#[\wà-ú]+ ?)+)$',r'<span>\1</span>',t).replace('\n','<br>')
corpo=''.join(f'''
<article><header><p class="dia">{d}{', 19h20' if ok else ', 18h'}</p><h2>{t}</h2>{'<p class="ok">Já está no ar</p>' if ok else ''}</header>
<div class="corpo"><div class="midia">{midia(m,t)}</div><div class="lado"><p class="txt">{leg(texto(k))}</p>{f'<p class="nota">{n}</p>' if n else ''}</div></div></article>''' for d,t,ok,m,k,n in P)
open(O+'index.html','w').write(f'''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Próximos posts da Lilla</title>
<meta name="claude:search" content="Prévia dos próximos seis posts do Instagram da Lilla em 3D, de 30 de dezembro a 10 de janeiro. Cada post mostra o dia, as fotos ou o vídeo e a legenda que vai ser publicada, para aprovar pelo celular. Calendário de conteúdo, em lilás e vinho.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
@font-face{{font-family:Fraunces;font-weight:600;font-display:swap;src:url(fraunces.woff2) format("woff2")}}@font-face{{font-family:"DM Sans";font-weight:400 700;font-display:swap;src:url(dmsans.woff2) format("woff2")}}
:root{{--bg:#CDBADD;--ink:#4E1A33;--papel:#FBF4EE;--mudo:#6B5160;--marca:#4E1A33;--sobre:#fff}}
@media(prefers-color-scheme:dark){{:root:not([data-theme=light]){{--bg:#2A0A1A;--ink:#F4E9F3;--papel:#3E1429;--mudo:#D3BFD6;--marca:#CDBADD;--sobre:#2A0A1A}}}}
:root[data-theme=dark]{{--bg:#2A0A1A;--ink:#F4E9F3;--papel:#3E1429;--mudo:#D3BFD6;--marca:#CDBADD;--sobre:#2A0A1A}}
*{{box-sizing:border-box;min-width:0}}body{{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 "DM Sans",system-ui,sans-serif;overflow-x:clip}}
h1,h2{{font-family:Fraunces,Georgia,serif;font-weight:600;letter-spacing:-.02em;line-height:1.06;margin:0;text-wrap:balance}}
@media(prefers-reduced-motion:reduce){{*{{animation:none!important;transition:none!important;scroll-behavior:auto!important}}}}
</style></head><body>
<style>.topo{{max-width:980px;margin:auto;padding:34px 18px 22px}}h1{{font-size:clamp(34px,9vw,52px)}}.topo p{{margin:12px 0 0;max-width:34em}}
main{{max-width:980px;margin:auto;padding:0 10px 40px;display:grid;gap:18px}}article{{background:var(--papel);border-radius:22px;padding:18px 0 20px;overflow:hidden}}
header{{padding:0 18px 14px}}h2{{font-size:26px;margin-top:4px}}.dia{{margin:0;font-weight:600;color:var(--mudo)}}.ok{{display:inline-block;margin:10px 0 0;padding:4px 12px;border-radius:99px;background:var(--marca);color:var(--sobre);font-weight:600;font-size:15px}}
.fila{{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 18px;scroll-padding:18px;scrollbar-width:none}}.fila img{{flex:0 0 84%;width:84%;height:auto;border-radius:12px;scroll-snap-align:start;display:block}}.fila img:only-child{{flex-basis:100%;width:100%}}
.conta{{margin:8px 18px 0;color:var(--mudo);font-size:15px}}video{{display:block;width:min(100% - 36px,360px);margin:0 auto;aspect-ratio:9/16;border-radius:14px;background:#4E1A33}}
.txt{{margin:18px 18px 0}}.txt span{{color:var(--mudo)}}.nota{{margin:16px 18px 0;padding:12px 16px;border-radius:12px;background:var(--marca);color:var(--sobre)}}
@media(min-width:760px){{.corpo{{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:10px;align-items:start}}.txt{{margin-top:0}}}}</style>
<div class="topo"><h1>Próximos posts do Instagram</h1><p>Os próximos cinco saem sozinhos, às 18h. A legenda está igual à que vai ser publicada, e os preços são os do site.</p></div>
<main>{corpo}</main></body></html>''')
print(os.listdir(O))
