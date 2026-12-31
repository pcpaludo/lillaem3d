#!/usr/bin/env python3
"""Gera os ícones (fonte/icones) e as imagens de compartilhamento (fonte/capas).

Uso: python3 fonte/ferramentas/capas/gerar.py        (precisa de: pip install playwright pillow, e do Chrome)
Rode de novo quando mudar uma foto, um nome ou um preço em fonte/dados/pecas.json.
"""
import asyncio, base64, io, json, os, shutil, sys
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

FONTE = Path(__file__).resolve().parents[2]
P = json.loads((FONTE / "dados" / "pecas.json").read_text(encoding="utf-8"))
b64 = lambda c: base64.b64encode(Path(c).read_bytes()).decode()
FONTES = f"""@font-face{{font-family:F;src:url(data:font/woff2;base64,{b64(FONTE/'fontes/fraunces-latin-600.woff2')});font-weight:600}}
@font-face{{font-family:D;src:url(data:font/woff2;base64,{b64(FONTE/'fontes/dmsans-latin-var.woff2')});font-weight:400 700}}"""
A = "M200 200C174 174 130 98 200 82L200 200ZM200 200C226 174 302 130 318 200L200 200ZM200 200C226 226 270 302 200 318L200 200ZM200 200C174 226 98 270 82 200L200 200Z"
B = "M200 200C226 174 270 98 200 82L200 200ZM200 200C226 226 302 270 318 200L200 200ZM200 200C174 226 130 302 200 318L200 200ZM200 200C174 174 98 130 82 200L200 200Z"
def flor(a, b, c, extra=""):
    return f'<svg viewBox="78 78 244 244" {extra}><path d="{A}" fill="{a}"/><path d="{B}" fill="{b}"/><circle cx="200" cy="200" r="13" fill="{c}"/></svg>'
MARCA = ("#BEABC9", "#9479B0", "#4E1A33")          # cores da flor, sempre as mesmas
chip = lambda: '<span class="chip">' + flor(*MARCA) + "</span>"
CHIP = ".chip{display:grid;place-items:center;width:62px;height:62px;border-radius:50%;background:#F7F0EB}.chip svg{width:46px!important}"
foto = lambda n: "data:image/jpeg;base64," + b64(FONTE / "img" / f"{n}.jpg")

def capa_peca(p):
    valor = p.get("preco_texto") or (f'R$ {p["preco"]}' if p.get("preco") else "")
    preco = f'<p class="preco">{valor}</p>' if valor else ""
    return f"""<style>{FONTES}{CHIP}*{{margin:0;box-sizing:border-box}}body{{width:1200px;height:630px;display:grid;grid-template-columns:1fr 540px;background:#CDBADD;color:#4E1A33;font-family:D}}
.t{{display:flex;flex-direction:column;padding:52px 40px 50px 60px}}.m{{display:flex;align-items:center;gap:13px;font:600 34px F}}.m svg{{width:50px}}
h1{{margin-top:auto;font:600 {70 if len(p['nome'])<24 else 58}px/1.02 F;letter-spacing:-.025em;text-wrap:balance}}.preco{{margin-top:20px;font:700 50px/1 D}}.r{{margin-top:26px;font:500 27px/1.3 D}}
.f{{padding:22px 22px 0;align-self:center;margin-right:46px;border-radius:26px;background:#FBF4EE;box-shadow:0 30px 60px -26px rgba(64,18,42,.55)}}.f img{{display:block;width:100%;height:486px;object-fit:cover;border-radius:9px}}.f p{{padding:15px 6px 18px;font:600 23px/1.2 D}}</style>
<div class="t"><div class="m">{chip()}Lilla em 3D</div><h1>{p['nome']}</h1>{preco}<p class="r">Enviamos para todo o Brasil</p></div>
<div class="f"><img src="{foto(p['fotos'][0]['arquivo'])}"><p>Peça pelo WhatsApp</p></div>"""

def capa_estante(titulo, fotos, linha):
    cel = "".join(f'<div><img src="{foto(f)}"></div>' for f in fotos)
    return f"""<style>{FONTES}{CHIP}*{{margin:0;box-sizing:border-box}}body{{width:1200px;height:630px;display:grid;grid-template-columns:1fr 622px;align-items:center;background:#CDBADD;color:#4E1A33;font-family:D}}
.t{{display:flex;flex-direction:column;height:100%;padding:52px 26px 50px 56px}}.m{{display:flex;align-items:center;gap:13px;font:600 34px F}}.m svg{{width:50px}}
h1{{margin-top:auto;font:600 66px/1 F;letter-spacing:-.03em}}.r{{margin-top:24px;font:500 27px/1.3 D}}
.e{{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-right:42px;padding:16px;border-radius:26px;background:#FBF4EE;box-shadow:0 30px 60px -26px rgba(64,18,42,.55)}}.e img{{display:block;width:100%;height:240px;object-fit:cover;border-radius:8px}}</style>
<div class="t"><div class="m">{chip()}Lilla em 3D</div><h1>{titulo}</h1><p class="r">{linha}</p></div><div class="e">{cel}</div>"""

def capa_larga(titulo, f, linha):
    return capa_peca({"nome": titulo, "fotos": [{"arquivo": f}]}).replace("1fr 540px", "1fr 660px").replace("Enviamos para todo o Brasil</p>", linha + "</p>").replace("height:486px", "height:478px")

def capa_palco(titulo, linha):
    """O vaso no palco escuro, para a página inicial e a do vaso. A imagem vem de ferramentas/vaso/fotos.py."""
    vaso = "data:image/webp;base64," + b64(FONTE / "img" / "vaso" / "parado.webp")
    return f"""<style>{FONTES}{CHIP}*{{margin:0;box-sizing:border-box}}body{{position:relative;overflow:hidden;width:1200px;height:630px;background:radial-gradient(430px 400px at 838px 320px,#7A4572 0,#572243 42%,#38102600 100%),linear-gradient(#320D21,#2A0A1A);color:#FBF4EE}}
.t{{position:absolute;inset:0 auto 0 0;width:640px;display:flex;flex-direction:column;padding:52px 0 52px 60px}}.m{{display:flex;align-items:center;gap:13px;font:600 34px F}}
h1{{margin-top:auto;font:600 80px/.98 F;letter-spacing:-.03em}}.r{{margin-top:24px;max-width:400px;font:500 29px/1.3 D;color:#E9DDEE}}
img{{position:absolute;right:-58px;top:-4px;width:auto;height:652px}}</style>
<img src="{vaso}"><div class="t"><div class="m">{chip()}Lilla em 3D</div><h1>{titulo}</h1><p class="r">{linha}</p></div>"""

async def main():
    ic, ca = FONTE / "icones", FONTE / "capas"
    ic.mkdir(exist_ok=True); ca.mkdir(exist_ok=True)
    async with async_playwright() as pw:
        exe = next((c for c in ("/usr/bin/google-chrome", "/usr/bin/chromium") if os.path.exists(c)), None)
        nav = await pw.chromium.launch(executable_path=exe, args=["--no-sandbox"])
        pg = await nav.new_page(viewport={"width": 1200, "height": 630})
        async def tira(html, w=1200, h=630, transp=False):
            await pg.set_viewport_size({"width": w, "height": h}); await pg.set_content(html); await pg.evaluate("document.fonts.ready")
            await pg.wait_for_timeout(60)
            return Image.open(io.BytesIO(await pg.screenshot(omit_background=transp)))
        # ícones
        cheio = lambda n, m: f'<style>*{{margin:0}}body{{width:{n}px;height:{n}px;display:grid;place-items:center;background:#F7F0EB}}svg{{width:{m}%}}</style>' + flor(*MARCA)
        for n, nome, m in ((180, "apple-touch-icon.png", 74), (192, "icone-192.png", 74), (512, "icone-512.png", 70)):
            (await tira(cheio(n, m), n, n)).convert("RGB").save(ic / nome, optimize=True)
        g = await tira('<style>*{margin:0}body{width:256px;height:256px;display:grid;place-items:center;background:transparent}svg{width:100%}</style>' + flor(*MARCA), 256, 256, True)
        g.save(ic / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
        (ic / "favicon.svg").write_text(flor(*MARCA, 'xmlns="http://www.w3.org/2000/svg"'), encoding="utf-8")
        # capas
        so = sys.argv[1:]
        async def salva(nome, html):
            if so and nome not in so: return
            (await tira(html)).convert("RGB").save(ca / f"{nome}.jpg", quality=86, optimize=True, progressive=True)
        await salva("inicio", capa_palco("Se dá para imaginar, a&nbsp;gente imprime.", "Para todo o Brasil"))
        await salva("vaso", capa_palco("Monte o seu&nbsp;vaso", "Escolha a forma e a cor e veja o preço na hora"))
        await salva("pecas", capa_estante("A estante da&nbsp;Lilla", ["mini-jesus-perto", "onda-lado-com-controle", "porta-controle-uso", "estojo", "aparecida", "escultura"], "Enviamos para todo o Brasil"))
        await salva("religiosos", capa_larga("Imagens religiosas em impressão&nbsp;3D", "religiosos-juntos", "De R$ 25 a R$ 40"))
        for p in P["itens"]:
            if p.get("pagina"): continue
            if (FONTE / "img" / f"{p['fotos'][0]['arquivo']}.jpg").exists():
                await salva(p["slug"], capa_peca(p))
        await nav.close()
    print(len(list(ca.glob("*.jpg"))), "capas e", len(list(ic.glob("*"))), "ícones")

asyncio.run(main())
