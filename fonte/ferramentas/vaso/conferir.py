#!/usr/bin/env python3
"""Confere se o vaso e o chaveiro aparecem de verdade. Rodar antes de publicar qualquer mudança em fonte/js.

Uso:  python3 fonte/build.py && python3 fonte/ferramentas/vaso/conferir.py
Abre o site como um cliente (celular, computador, animações desligadas, e computador sem placa de vídeo), espera e
conta os pontos desenhados. Não usa raiz.pose, que acerta a forma sozinha: em 23/12/2026 os testes com pose passaram
e o vaso foi ao ar vazio para quem tinha 3D.
"""
import asyncio
import functools
import http.server
import io
import sys
import threading

from PIL import Image
from playwright.async_api import async_playwright

from fotos import FONTE, FORCA, Quieto

COM_3D = ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
SEM_3D = ["--no-sandbox", "--disable-gpu", "--disable-3d-apis"]
CELULAR = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
TELAS = {"celular": CELULAR, "computador": dict(viewport={"width": 1390, "height": 876}), "animações desligadas": dict(CELULAR, reduced_motion="reduce")}
PAGINAS = [("/", "[data-vaso-alvo]"), ("/vaso/#7-170-25-85-23-amarelo", "[data-vaso-alvo]"), ("/brindes/", ".chaveiro__vao")]


def pontos(png):
    """Pontos mais claros que o fundo vinho do palco."""
    im = Image.open(io.BytesIO(png)).convert("RGB")
    px = im.load()
    return sum(sum(px[x, y]) > 330 for y in range(0, im.height, 4) for x in range(0, im.width, 4))


async def principal():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quieto, directory=str(FONTE.parent / "site")))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    falhas = 0
    async with async_playwright() as pw:
        for jeito, args in (("3D", COM_3D), ("leve", SEM_3D)):
            nav = await pw.chromium.launch(channel="chrome", args=args)
            for tela, op in TELAS.items():
                for pagina, alvo in PAGINAS:
                    cx = await nav.new_context(**op)
                    if jeito == "3D":
                        await cx.add_init_script(FORCA)
                    pg, erros = await cx.new_page(), []
                    pg.on("pageerror", lambda e: erros.append(str(e)[:200]))
                    await pg.goto(f"http://127.0.0.1:{srv.server_port}{pagina}")
                    await pg.wait_for_function("() => document.querySelector('.viva')", timeout=30000)
                    await pg.locator(alvo).scroll_into_view_if_needed()
                    await pg.wait_for_timeout(1500)
                    n = pontos(await pg.locator(alvo).screenshot())
                    certo = n > 400 and not erros
                    falhas += not certo
                    print("ok   " if certo else "FALHA", jeito, tela, pagina, n, "pontos", erros or "", flush=True)
                    await cx.close()
            await nav.close()
    print("Tudo aparece." if not falhas else f"{falhas} falhas: NÃO PUBLICAR.")
    sys.exit(bool(falhas))


if __name__ == "__main__":
    asyncio.run(principal())
