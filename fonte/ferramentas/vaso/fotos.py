#!/usr/bin/env python3
"""Tira as imagens paradas do vaso com o próprio desenho do site.

Uso:  python3 fonte/build.py && python3 fonte/ferramentas/vaso/fotos.py [nome ...]
Precisa de: pip install playwright pillow, e do Chrome. Os vasos prontos estão em fonte/dados/vasos.json.
Sai em fonte/img/vaso/: parado.webp (página sem JavaScript e capas) e um arquivo por vaso pronto.
"recortes" faz mesa.webp, barra.webp e cabecote.webp, que o vaso2d.js usa em computador sem placa de vídeo, e
fonte/dados/vaso2d.json, com o ponto e a escala de cada um.
"chaveiro" faz fonte/img/chaveiro/parado.webp.
"conjunto" faz fonte/img/vaso-conjunto.jpg (4:5), a imagem da vitrine de peças, com três vasos na mesma escala.
"""
import asyncio
import base64
import functools
import http.server
import io
import json
import os
import sys
import threading
from pathlib import Path

from PIL import Image
from playwright.async_api import async_playwright

FONTE = Path(__file__).resolve().parents[2]
SAIDA = FONTE / "img" / "vaso"
VASOS = json.loads((FONTE / "dados" / "vasos.json").read_text(encoding="utf-8"))["prontos"]
# deixa o Chrome sem placa de vídeo desenhar também
FORCA = """const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,a){if(a&&a.failIfMajorPerformanceCaveat)a={...a,failIfMajorPerformanceCaveat:false};return o.call(this,t,a)};
const gp=WebGL2RenderingContext.prototype.getParameter;WebGL2RenderingContext.prototype.getParameter=function(k){return k===37446||k===7937?"placa de teste":gp.call(this,k)};"""
# larg e alt: tamanho da imagem. alvoL e alvoA: o espaço do vaso dentro dela, quando a mesa passa dos lados e de baixo
TIRA = """async ([codigo, larg, alt, modo, giro, sobe, so, alvoL, alvoA]) => {
  const v = document.querySelector('[data-vaso]'), a = v.querySelector('[data-vaso-alvo]'), t = v.querySelector('canvas');
  alvoL = alvoL || larg; alvoA = alvoA || alt;
  a.style.cssText = `position:fixed;left:${(larg - alvoL) / 2}px;top:0;width:${alvoL}px;height:${alvoA}px;min-height:0;margin:0`;
  t.style.cssText = `top:0;left:${(alvoL - larg) / 2}px;width:${larg}px;height:${alt}px;-webkit-mask:none;mask:none`;
  if (location.hash !== '#' + codigo) { location.hash = codigo; await new Promise(r => setTimeout(r, 300)); }
  t.width = larg * 2; t.height = alt * 2;
  v.pose(modo, modo === 'previa' ? 0 : modo === 'pronto' ? 2 : .62, giro, sobe, so);
  t.width = larg * 2; t.height = alt * 2;
  v.pose(modo, modo === 'previa' ? 0 : modo === 'pronto' ? 2 : .62, giro, sobe, so);
  return t.toDataURL('image/png');
}"""


# Mesa, barra e cabeçote, cada um sozinho, com o ponto que serve de referência e quantos pontos de tela tem um decímetro ali
RECORTE = """async ([oQue, larg, alt, cima]) => {
  const v = document.querySelector('[data-vaso]'), a = v.querySelector('[data-vaso-alvo]'), t = v.querySelector('canvas');
  a.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:760px;min-height:0;margin:0';
  t.style.cssText = `top:${-cima}px;left:${(800 - larg) / 2}px;width:${larg}px;height:${alt}px;-webkit-mask:none;mask:none`;
  if (location.hash !== '#5-90-50-55-20-lilas') { location.hash = '5-90-50-55-20-lilas'; await new Promise(r => setTimeout(r, 300)); }
  let onde;
  for (let i = 0; i < 2; i++) { t.width = larg * 2; t.height = alt * 2; onde = v.pose('imprimindo', .001, -1.5708, .245, oQue)[oQue]; }
  return [t.toDataURL('image/png'), onde];
}"""


class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def papel(larg, alt, cima="#C9B6DC", baixo="#A78CC2"):
    """Fundo liso de estúdio, claro de um lado, como nas fotos das peças."""
    im = Image.new("RGB", (larg, alt))
    a, b = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in (cima, baixo)]
    px = im.load()
    for y in range(alt):
        for x in range(larg):
            t = min(1, max(0, .62 * (y / alt) + .38 * (x / larg)))
            t = t * t * (3 - 2 * t)
            px[x, y] = tuple(round(u + (v - u) * t) for u, v in zip(a, b))
    return im


# código, giro, centro x, base y, tamanho (os três na mesma escala; o de trás é um pouco menor)
CONJUNTO = [("9-180-0-100-25-branco", .2, .285, .725, .88), ("4-180-15-95-24-roxo", .1, .725, .755, .92), ("9-120-60-90-19-laranja", 0, .475, .900, 1.0)]


async def principal(quais):
    SAIDA.mkdir(parents=True, exist_ok=True)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quieto, directory=str(FONTE.parent / "site")))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    lista = [("parado", "5-90-50-55-20-lilas", 1000, 836, "pronto", -.1, .245, False, 800, 700, 760)]
    lista += [(v["id"], v["codigo"], 480, 480, "pronto", v.get("giro", 0), .20, True, 400, 0, 0) for v in VASOS]
    async with async_playwright() as pw:
        exe = next((c for c in ("/usr/bin/google-chrome", "/usr/bin/chromium") if os.path.exists(c)), None)
        nav = await pw.chromium.launch(executable_path=exe, args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = await nav.new_page(viewport={"width": 1300, "height": 1100}, reduced_motion="reduce")
        await pg.add_init_script(FORCA)
        await pg.goto(f"http://127.0.0.1:{srv.server_port}/vaso/")
        await pg.wait_for_function("() => document.querySelector('[data-vaso]').classList.contains('viva')", timeout=60000)
        await pg.wait_for_timeout(500)
        for nome, codigo, larg, alt, modo, giro, sobe, so, final, alvo_l, alvo_a in lista:
            if quais and nome not in quais:
                continue
            url = await pg.evaluate(TIRA, [codigo, larg, alt, modo, giro, sobe, so, alvo_l, alvo_a])
            im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1])))
            im.resize((final, round(final * alt / larg)), Image.LANCZOS).save(SAIDA / f"{nome}.webp", quality=74 if nome == "parado" else 82, method=6)
            print(nome, codigo, (SAIDA / f"{nome}.webp").stat().st_size // 1024, "KB", flush=True)
        if not quais or "recortes" in quais:
            medidas = {}
            for nome, larg, alt, cima, lado in (("mesa", 1040, 860, 0, 1000), ("barra", 1300, 860, 60, 640), ("cabecote", 400, 1010, 250, 0)):
                url, onde = await pg.evaluate(RECORTE, [nome, larg, alt, cima])
                im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1])))
                x0, y0, x1, y1 = im.getbbox()
                if nome == "cabecote":  # sem o fio, que a página desenha na cor do vaso
                    alfa = im.getchannel("A")
                    y0 = next(y for y in range(im.height) if (c := alfa.crop((0, y, im.width, y + 1)).getbbox()) and c[2] - c[0] > 100)
                im = im.crop((x0, y0, x1, y1))
                r = min(1, lado / im.width) if lado else .8  # quanto encolhe
                im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
                im.save(SAIDA / f"{nome}.webp", quality=80, alpha_quality=80, method=6)
                k = 2 * r
                medidas[nome] = {"x": round(onde[0] * k - x0 * r, 1), "y": round(onde[1] * k - y0 * r, 1), "px": round(onde[2] * k, 2)}
                if len(onde) > 3:
                    medidas[nome]["alto"] = round(onde[3] * k, 1)
                print(nome, im.size, medidas[nome], (SAIDA / f"{nome}.webp").stat().st_size // 1024, "KB", flush=True)
            (FONTE / "dados" / "vaso2d.json").write_text(json.dumps(medidas, indent=2) + "\n", encoding="utf-8")
        if not quais or "conjunto" in quais:
            W, H, L, A = 1200, 1500, 900, 1300
            fundo = papel(W, H).convert("RGBA")
            for codigo, giro, cx, by, tam in CONJUNTO:
                url = await pg.evaluate(TIRA, [codigo, L, A, "pronto", giro, .22, True, 0, 0])
                im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1])))
                h = int(codigo.split("-")[4])
                esc = .96 * tam * (1 + (h - 20) * (.044 if h > 20 else .029))  # desfaz o zoom da câmera, para a escala ficar igual
                larg, alt = round(L * 1.04 * esc), round(A * 1.04 * esc)
                im = im.resize((larg, alt), Image.LANCZOS)
                camada = Image.new("RGBA", (W, H))
                camada.paste(im, (round(cx * W - larg / 2), round(by * H - .825 * alt)))
                fundo.alpha_composite(camada)
            fundo.convert("RGB").save(FONTE / "img" / "vaso-conjunto.jpg", quality=92, optimize=True)
            print("conjunto")
        if not quais or "chaveiro" in quais:
            await pg.goto(f"http://127.0.0.1:{srv.server_port}/brindes/")
            await pg.wait_for_function("() => document.querySelector('[data-chaveiro]').classList.contains('viva')", timeout=60000)
            await pg.wait_for_timeout(600)
            url = await pg.evaluate("""() => { const v = document.querySelector('[data-chaveiro]'), t = v.querySelector('canvas');
              t.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:562px;z-index:99'; t.width = 1800; t.height = 1124;
              v.pose(-.30, -.60); return t.toDataURL('image/png'); }""")
            im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).resize((720, 450), Image.LANCZOS)
            im.save(FONTE / "img" / "chaveiro" / "parado.webp", quality=76, method=6)
            print("chaveiro", (FONTE / "img" / "chaveiro" / "parado.webp").stat().st_size // 1024, "KB")
        await nav.close()


if __name__ == "__main__":
    asyncio.run(principal(sys.argv[1:]))
