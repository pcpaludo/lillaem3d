"""Artes do Instagram: cada post e um vao da estante (1080x1440), com etiqueta e preco."""
import asyncio, base64, io, json, os, re, sys
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright
AQUI=Path(__file__).resolve().parent; FONTE=AQUI.parent; PRONTO=AQUI/'pronto'
b64=lambda c: base64.b64encode(Path(c).read_bytes()).decode()
ic=(FONTE/'partes/icones.html').read_text()
def icone(n):
    m=re.search(r'<!--\s*icone:\s*'+re.escape(n)+r'\s*-->\s*(<svg.*?</svg>)',ic,re.S); return m.group(1)
A="M200 200C174 174 130 98 200 82L200 200ZM200 200C226 174 302 130 318 200L200 200ZM200 200C226 226 270 302 200 318L200 200ZM200 200C174 226 98 270 82 200L200 200Z"
B="M200 200C226 174 270 98 200 82L200 200ZM200 200C226 226 302 270 318 200L200 200ZM200 200C174 226 130 302 200 318L200 200ZM200 200C174 174 98 130 82 200L200 200Z"
flor=f'<svg viewBox="78 78 244 244"><path d="{A}" fill="#BEABC9"/><path d="{B}" fill="#9479B0"/><circle cx="200" cy="200" r="13" fill="#4E1A33"/></svg>'
CSS=f"""@font-face{{font-family:F;src:url(data:font/woff2;base64,{b64(FONTE/'fontes/fraunces-latin-600.woff2')});font-weight:600}}
@font-face{{font-family:D;src:url(data:font/woff2;base64,{b64(FONTE/'fontes/dmsans-latin-var.woff2')});font-weight:400 700}}
*{{box-sizing:border-box;margin:0;padding:0}}ul,ol{{list-style:none}}
body{{width:1080px;height:1440px;background:#FBF4EE;color:#4E1A33;font-family:D;font-variant-numeric:lining-nums}}
.vao{{position:absolute;left:34px;top:34px;width:1012px;height:1180px;border-radius:20px;overflow:hidden;background:#CDBADD}}
.vao>img{{display:block;width:100%;height:100%;object-fit:cover}}
.vao::after{{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:inset 0 44px 48px -42px rgba(50,14,35,.55),inset 34px 0 40px -40px rgba(50,14,35,.42),inset -22px 0 32px -32px rgba(50,14,35,.3)}}
.etq{{position:absolute;left:48px;right:48px;top:1214px;height:226px;display:flex;align-items:center;justify-content:space-between;gap:30px;padding-bottom:10px}}
.etq h1{{font:600 62px/1.03 F;letter-spacing:-.022em;text-wrap:balance}}.etq p{{margin-top:12px;font:500 37px/1.25 D;color:#634C58}}
.preco{{flex:none;font:700 86px/1 D;letter-spacing:-.02em;white-space:nowrap}}.preco small{{font-size:46px;font-weight:600;margin-right:8px;letter-spacing:0}}
.seta{{flex:none;display:grid;place-items:center;width:104px;height:104px;border-radius:50%;background:#4E1A33;color:#fff}}.seta svg{{width:52px;height:52px}}
.papel{{position:absolute;inset:0;padding:74px 66px;display:flex;flex-direction:column}}
.vinho{{background:#4E1A33;color:#fff}}.lilas{{background:#CDBADD}}.uva{{background:#76559A;color:#fff}}.bruma{{background:#EFE7F4}}
.papel h2{{font:600 104px/.99 F;letter-spacing:-.03em;text-wrap:balance}}.papel .sub{{margin-top:26px;font:500 44px/1.32 D}}
.passos{{margin-top:auto;display:grid;gap:0}}.passos li{{display:grid;grid-template-columns:112px 1fr;align-items:start;padding:34px 0;border-top:3px solid rgba(255,255,255,.22)}}
.passos b{{font:600 92px/.9 F;color:#CDBADD}}.passos h3{{font:600 52px/1.1 D}}.passos p{{margin-top:8px;font:500 38px/1.3 D;color:#E9DDEE}}
.tab{{margin-top:auto;width:100%;border-collapse:collapse;background:#fff;border-radius:26px;overflow:hidden}}.tab th,.tab td{{padding:32px 26px;text-align:left;border-bottom:3px solid #EFE7F4;white-space:nowrap}}
.tab th{{font:600 72px/1 F}}.tab td:nth-child(2){{font:700 46px/1.1 D}}.tab td:nth-child(3){{font:500 37px/1.1 D;color:#634C58}}.tab thead th{{padding:24px 26px;font:500 34px/1 D;color:#634C58}}.tab tr:last-child>*{{border:0}}
.zap{{margin-top:auto}}.zap .n{{display:flex;align-items:center;gap:26px;padding:40px 44px;border-radius:30px;background:#4E1A33;color:#fff;font:600 74px/1 F;letter-spacing:-.02em}}.zap .n svg{{flex:none;width:70px;height:70px}}
.zap p{{margin-top:28px;font:500 42px/1.35 D}}.chip{{display:grid;place-items:center;width:128px;height:128px;border-radius:50%;background:#F7F0EB}}.chip svg{{width:96px}}
.lista{{margin-top:auto;display:grid}}.lista li{{display:flex;align-items:center;gap:30px;padding:36px 0;border-top:3px solid rgba(78,26,51,.2);font:600 48px/1.22 D}}.lista svg{{flex:none;width:66px;height:66px}}
.lista--vinho li{{border-top-color:rgba(255,255,255,.24)}}.lista--vinho svg{{color:#CDBADD}}.lista--vinho{{margin-bottom:44px}}
.comp{{position:absolute;inset:0}}.comp img{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%}}.comp .m{{clip-path:inset(0 50% 0 0)}}.comp i{{position:absolute;top:0;bottom:0;left:50%;width:7px;margin-left:-3.5px;background:#fff}}
.comp .al{{position:absolute;left:50%;top:50%;display:grid;place-items:center;width:126px;height:126px;margin:-63px 0 0 -63px;border-radius:50%;background:#fff;box-shadow:0 18px 50px rgba(64,18,42,.35)}}.comp .al svg{{width:62px;height:62px}}
.comp span{{position:absolute;top:44px;padding:14px 30px;border-radius:20px;background:#fff;font:600 42px/1.2 D}}.comp .a{{left:44px}}.comp .b{{right:44px}}
"""
foto=lambda n: 'data:image/jpeg;base64,'+b64(AQUI/'fotos'/f'{n}.jpg')
def etq(t,s='',preco=None,seta=False):
    d=f'<div class="preco"><small>R$</small>{preco}</div>' if preco else (f'<div class="seta">{icone("seta-dir")}</div>' if seta else '')
    return f'<div class="etq"><div><h1>{t}</h1>'+(f'<p>{s}</p>' if s else '')+f'</div>{d}</div>'
def peca(f,t,s='',preco=None,seta=False): return f'<div class="vao"><img src="{foto(f)}"></div>'+etq(t,s,preco,seta)
def papel(cor,html,t,s='',seta=False): return f'<div class="vao"><div class="papel {cor}">{html}</div></div>'+etq(t,s,None,seta)
def comparar(t,s,seta=False):
    I=str(FONTE/'img')+'/'; g=lambda n:'data:image/jpeg;base64,'+b64(I+n+'.jpg')
    return f'<div class="vao"><div class="comp"><img src="{g("previa-foto")}"><img class="m" src="{g("previa-modelo")}"><i></i><div class="al">{icone("setas")}</div><span class="a">A prévia</span><span class="b">A peça</span></div></div>'+etq(t,s,None,seta)
ZAP=f'<div class="zap"><div class="n">{icone("mensagem")}(66) 99209-6109</div><p>Ou toque no link da bio.</p></div>'
async def tira(lista,W=1080,H=1440,css=''):
    async with async_playwright() as pw:
        b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await b.new_page(viewport={'width':W,'height':H})
        for nome,html in lista:
            await pg.set_content(f'<style>{CSS}{css}</style>{html}'); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(80)
            p=PRONTO/nome; p.parent.mkdir(parents=True,exist_ok=True)
            Image.open(io.BytesIO(await pg.screenshot())).convert('RGB').save(p,quality=94,subsampling=0)
        await b.close()
