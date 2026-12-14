#!/usr/bin/env python3
"""Monta o site da Lilla em 3D.

Uso:  python3 fonte/build.py
Lê tudo de fonte/ e escreve o site pronto em site/ (a pasta que vai para o ar).
Precisa de Python 3.8+ e Pillow (pip install pillow) para gerar as fotos.
"""
import datetime
import hashlib
import json
import math
import re
import shlex
import shutil
import sys
from html import escape
from pathlib import Path
from urllib.parse import quote

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "fonte"
SAIDA = RAIZ / "site"

SITE = json.loads((FONTE / "site.json").read_text(encoding="utf-8"))
FAIXAS = json.loads((FONTE / "dados" / "faixas.json").read_text(encoding="utf-8"))
DUVIDAS = json.loads((FONTE / "dados" / "duvidas.json").read_text(encoding="utf-8"))["itens"]
PECAS = json.loads((FONTE / "dados" / "pecas.json").read_text(encoding="utf-8"))["itens"]
HOJE = datetime.date.today()

# Larguras geradas para cada foto (4:5). A de 900 também sai em JPG para navegadores antigos.
LARGURAS = (240, 480, 640, 900)


# ---------------------------------------------------------------- utilidades

def wa(mensagem):
    """Link do WhatsApp com a mensagem já escrita."""
    return f"https://wa.me/{SITE['whatsapp']}?text={quote(mensagem, safe='')}"


def ler(caminho):
    return Path(caminho).read_text(encoding="utf-8")


def hash_curto(dados):
    return hashlib.sha256(dados.encode("utf-8")).hexdigest()[:10]


def ler_icones():
    """partes/icones.html tem blocos '<!-- icone: nome -->' seguidos do <svg>."""
    icones = {}
    texto = ler(FONTE / "partes" / "icones.html")
    for nome, svg in re.findall(r"<!--\s*icone:\s*([\w-]+)\s*-->\s*(<svg.*?</svg>)", texto, re.S):
        svg = svg.replace("<svg ", '<svg aria-hidden="true" focusable="false" ', 1)
        icones[nome] = " ".join(svg.split())
    return icones


ICONES = ler_icones()


# ---------------------------------------------------------------- fotos

def gerar_fotos():
    try:
        from PIL import Image
    except ImportError:
        sys.exit("Falta o Pillow para gerar as fotos: pip install pillow")
    destino = SAIDA / "img"
    destino.mkdir(parents=True, exist_ok=True)
    medidas = {}
    for origem in sorted((FONTE / "img").glob("*.jpg")):
        nome = origem.stem
        if nome == "capa":
            shutil.copy(origem, destino / "capa.jpg")
            continue
        foto = Image.open(origem).convert("RGB")
        for largura in LARGURAS:
            altura = round(foto.height * largura / foto.width)
            menor = foto.resize((largura, altura), Image.LANCZOS)
            menor.save(destino / f"{nome}-{largura}.webp", "WEBP", quality=80, method=6)
            if largura == LARGURAS[-1]:
                menor.save(destino / f"{nome}-{largura}.jpg", "JPEG", quality=82, optimize=True, progressive=True)
                medidas[nome] = (largura, altura)
    return medidas


# ---------------------------------------------------------------- simulador

def dados_simulador():
    """Transforma as premissas em coeficientes de preço.

    Para n peças: preço bruto = B + A × n (antes do arredondamento e do mínimo).
    Guardamos (B, A) para menos de 10 peças e para 10 ou mais, na peça mais simples
    e na mais cheia de cada combinação. Custos e lucro não vão para o site.
    """
    c = FAIXAS["custos"]
    maquina_h = (c["consumo_watts"] / 1000 * c["tarifa_kwh"]
                 + c["impressora_reais"] / c["vida_util_horas"]
                 + c["manutencao_por_hora"])
    falhas = 1 + c["falhas_pct"] / 100
    minuto = c["hora_trabalho"] / 60
    extra = c["trabalho_por_peca_extra_min"] * minuto
    combos = {}
    for t, tam in FAIXAS["tamanhos"].items():
        for m, mat in FAIXAS["materiais"].items():
            for cores in (1, 4):
                limites = []
                for i in (0, 1):
                    g, h = tam["gramas"][i], tam["horas"][i]
                    trabalho = c["trabalho_pedido_min"]
                    if cores > 1:
                        vc = FAIXAS["varias_cores"][t]
                        g += vc["gramas"][i]
                        h += vc["horas"][i]
                        trabalho += c["trabalho_varias_cores_min"]
                    h *= mat["fator_tempo"]
                    fixo = trabalho * minuto - extra
                    coef = []
                    for lote, lucro in ((1.0, c["lucro_pct"]), (c["fator_tempo_lote"], c["lucro_quantidade_pct"])):
                        por_peca = (g / 1000 * c["kg"][m] + h * lote * maquina_h) * falhas + extra
                        k = 1 + lucro / 100
                        coef += [round(fixo * k, 4), round(por_peca * k, 4)]
                    limites.append(coef)
                combos[f"{t}|{m}|{cores}"] = limites
    return {
        "minimo": c["minimo_pedido"],
        "arred": c["arredondar_para"],
        "qd": c["quantidade_com_desconto"],
        "tam": {k: {"rotulo": v["rotulo"], "ate": v["ate_cm"]} for k, v in FAIXAS["tamanhos"].items()},
        "mat": {k: v["rotulo"] for k, v in FAIXAS["materiais"].items()},
        "c": combos,
    }


def preco_simulado(dados, t, m, cores, n):
    """Mesma conta do simulador.js, para conferir e para a tabela do README."""
    saida = []
    for b1, a1, b2, a2 in dados["c"][f"{t}|{m}|{1 if cores == 1 else 4}"]:
        bruto = b1 + a1 * n if n < dados["qd"] else b2 + a2 * n
        saida.append(max(dados["minimo"], math.ceil(bruto / dados["arred"] - 1e-9) * dados["arred"]))
    return tuple(saida)


# ---------------------------------------------------------------- modelos

class Montador:
    def __init__(self, medidas, simulador):
        self.medidas = medidas
        self.simulador = simulador

    def foto(self, args):
        nome = args[0]
        op = dict(a.split("=", 1) for a in args[1:] if "=" in a)
        if nome not in self.medidas:
            sys.exit(f"Foto não encontrada: fonte/img/{nome}.jpg")
        largura, altura = self.medidas[nome]
        prioridade = op.get("prioridade") == "1"
        tam = op.get("tam", "(min-width: 900px) 33vw, 90vw")
        srcset = ", ".join(f"/img/{nome}-{l}.webp {l}w" for l in LARGURAS)
        carregar = 'loading="eager" fetchpriority="high"' if prioridade else 'loading="lazy"'
        classe = f' class="{op["classe"]}"' if op.get("classe") else ""
        return (f'<picture{classe}><source type="image/webp" srcset="{srcset}" sizes="{tam}">'
                f'<img src="/img/{nome}-{LARGURAS[-1]}.jpg" width="{largura}" height="{altura}" '
                f'alt="{escape(op.get("alt", ""))}" {carregar} decoding="async"></picture>')

    def galeria(self):
        itens = []
        for p in PECAS:
            msg = f"Olá! Vi no site da Lilla em 3D a peça \"{p['titulo']}\" e quero uma assim ou parecida."
            itens.append(
                '<li class="carrossel__item"><article class="peca">'
                + self.foto([p["foto"], f"alt={p['alt']}", "tam=(min-width: 900px) 300px, 78vw", "classe=peca__foto"])
                + f'<div class="peca__corpo"><p class="etiqueta">{p["categoria"]}</p>'
                f'<h3 class="peca__titulo">{p["titulo"]}</h3><p class="peca__texto">{p["texto"]}</p>'
                f'<a class="link-forte" href="{wa(msg)}">Quero uma assim</a></div></article></li>')
        itens.append(
            '<li class="carrossel__item"><article class="peca peca--ideia">'
            '<div class="peca__corpo"><p class="etiqueta etiqueta--clara">Sob medida</p>'
            '<h3 class="peca__titulo">A sua ideia entra aqui.</h3>'
            '<p class="peca__texto">Ela não precisa estar nesta página. Mande uma foto, um desenho ou só explique o que você precisa.</p>'
            f'<a class="botao botao--claro" href="{wa("Olá! Vim pelo site da Lilla em 3D. Tenho uma ideia e vou mandar a foto.")}">Mandar minha ideia</a>'
            '</div></article></li>')
        return "\n".join(itens)

    def duvidas(self, qual):
        itens = [d for d in DUVIDAS if qual == "todas" or d.get("inicio")]
        return "\n".join(
            f'<details class="sanfona"><summary class="sanfona__pergunta">{d["pergunta"]}'
            f'<span class="sanfona__icone" aria-hidden="true"></span></summary>'
            f'<div class="sanfona__resposta"><p>{d["resposta"]}</p></div></details>' for d in itens)

    def tag(self, conteudo, ctx):
        nome, _, resto = conteudo.strip().partition(" ")
        resto = resto.strip()
        if nome == "parte":
            args = shlex.split(resto)
            novo = dict(ctx)
            novo.update(dict(a.split("=", 1) for a in args[1:]))
            return self.montar(ler(FONTE / "partes" / f"{args[0]}.html"), novo)
        if nome == "wa":
            return wa(resto or SITE["msg_padrao"])
        if nome == "foto":
            return self.foto(shlex.split(resto))
        if nome == "icone":
            if resto not in ICONES:
                sys.exit(f"Ícone não encontrado: {resto}")
            return ICONES[resto]
        if nome == "galeria":
            return self.galeria()
        if nome == "duvidas":
            return self.duvidas(resto or "inicio")
        if nome == "bolinhas":
            n = int(resto)
            bolas = "".join('<i class="cheia"></i>' if i < n else "<i></i>" for i in range(3))
            return f'<span class="bolinhas" role="img" aria-label="{n} de 3">{bolas}</span>'
        if nome == "dados_simulador":
            js = json.dumps(self.simulador, ensure_ascii=False, separators=(",", ":"))
            return f'<script type="application/json" id="dados-simulador">{js}</script>'
        sys.exit(f"Marcação desconhecida: {{% {conteudo} %}}")

    def montar(self, texto, ctx):
        texto = re.sub(r"\{%(.*?)%\}", lambda m: self.tag(m.group(1), ctx), texto, flags=re.S)

        def var(m):
            chave = m.group(1)
            if chave not in ctx:
                sys.exit(f"Variável sem valor: {{{{{chave}}}}}")
            return str(ctx[chave])
        return re.sub(r"\{\{\s*([\w]+)\s*\}\}", var, texto)


def ler_pagina(arquivo):
    texto = ler(arquivo)
    m = re.match(r"\s*<!--(.*?)-->", texto, re.S)
    meta = {}
    if m:
        for linha in m.group(1).strip().splitlines():
            if ":" in linha:
                k, v = linha.split(":", 1)
                meta[k.strip()] = v.strip()
        texto = texto[m.end():]
    return meta, texto


def json_ld(meta):
    blocos = []
    if meta["caminho"] == "/":
        blocos.append({
            "@context": "https://schema.org", "@type": "LocalBusiness",
            "name": SITE["nome"], "url": SITE["url"] + "/", "image": SITE["url"] + "/img/capa.jpg",
            "description": meta["descricao"], "telephone": "+55 66 99209-6109",
            "areaServed": {"@type": "City", "name": SITE["cidade"]},
            "address": {"@type": "PostalAddress", "addressLocality": SITE["cidade"],
                        "addressRegion": SITE["uf"], "addressCountry": "BR"},
            "sameAs": [f"https://instagram.com/{SITE['instagram']}"],
        })
    if meta.get("faq") == "sim":
        blocos.append({
            "@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [{"@type": "Question", "name": d["pergunta"],
                            "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", d["resposta"])}}
                           for d in DUVIDAS],
        })
    return "\n".join(f'<script type="application/ld+json">{json.dumps(b, ensure_ascii=False)}</script>' for b in blocos)


def minificar_css(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    linhas = [l.strip() for l in css.splitlines()]
    return "\n".join(l for l in linhas if l) + "\n"


# ---------------------------------------------------------------- montagem

def principal():
    if SAIDA.exists():
        shutil.rmtree(SAIDA)
    SAIDA.mkdir()

    medidas = gerar_fotos()
    simulador = dados_simulador()

    # Fontes, ícone e arquivos com nome versionado (cache longo no navegador).
    shutil.copytree(FONTE / "fontes", SAIDA / "fonts")
    shutil.copy(FONTE / "partes" / "favicon.svg", SAIDA / "favicon.svg")
    css = minificar_css(ler(FONTE / "css" / "lilla.css"))
    js_site = ler(FONTE / "js" / "site.js")
    js_sim = ler(FONTE / "js" / "simulador.js")
    nomes = {
        "css": f"/css/lilla.{hash_curto(css)}.css",
        "js_site": f"/js/site.{hash_curto(js_site)}.js",
        "js_sim": f"/js/simulador.{hash_curto(js_sim)}.js",
    }
    for chave, conteudo in (("css", css), ("js_site", js_site), ("js_sim", js_sim)):
        destino = SAIDA / nomes[chave].lstrip("/")
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(conteudo, encoding="utf-8")

    montador = Montador(medidas, simulador)
    base = ler(FONTE / "partes" / "base.html")
    paginas = []
    for arquivo in sorted((FONTE / "paginas").glob("*.html")):
        meta, corpo = ler_pagina(arquivo)
        caminho = meta["caminho"]
        ctx = {k: v for k, v in SITE.items() if isinstance(v, str)}
        ctx.update(meta)
        ctx.update({
            "id": arquivo.stem,
            "ano": str(HOJE.year),
            "url_pagina": SITE["url"] + caminho,
            "wa_padrao": wa(SITE["msg_padrao"]),
            "css": nomes["css"],
            "js_site": nomes["js_site"],
            "js_extra": f'<script src="{nomes["js_sim"]}" defer></script>' if meta.get("simulador") == "sim" else "",
            "ld_json": json_ld(meta),
            "robos": '<meta name="robots" content="noindex">' if meta.get("indexar") == "nao" else "",
        })
        for item in ("inicio", "materiais", "reposicao", "brindes", "como-pedir"):
            ctx["atual_" + item.replace("-", "_")] = ' aria-current="page"' if arquivo.stem == item else ""
        fotos = [x.strip() for x in meta.get("precarregar_foto", "").split(",") if x.strip()]
        ctx["precarregar"] = "".join(
            f'<link rel="preload" as="image" type="image/webp" fetchpriority="high" '
            f'imagesrcset="{", ".join(f"/img/{foto}-{l}.webp {l}w" for l in LARGURAS)}" '
            f'imagesizes="{meta.get("precarregar_tam", "90vw")}">' for foto in fotos)
        ctx["conteudo"] = montador.montar(corpo, ctx)
        ctx["chamada"] = "" if meta.get("chamada") == "nao" else montador.montar(ler(FONTE / "partes" / "chamada.html"), ctx)
        html = montador.montar(base, ctx)
        html = re.sub(r"\n\s*\n+", "\n", html)
        if "{{" in html or "{%" in html:
            sys.exit(f"Sobrou marcação sem trocar em {arquivo.name}")
        destino = SAIDA / ("404.html" if caminho == "/404.html" else caminho.strip("/") + "/index.html" if caminho != "/" else "index.html")
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(html, encoding="utf-8")
        if meta.get("indexar") != "nao":
            paginas.append(caminho)

    # Arquivos de apoio
    (SAIDA / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE['url']}/sitemap.xml\n", encoding="utf-8")
    urls = "".join(f"<url><loc>{SITE['url']}{p}</loc><lastmod>{HOJE.isoformat()}</lastmod></url>" for p in sorted(paginas, key=lambda p: (p != "/", p)))
    (SAIDA / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n', encoding="utf-8")
    # Endereços curtos que levam ao WhatsApp com mensagem pronta (o Cloudflare Pages lê o _redirects)
    (SAIDA / "_redirects").write_text("".join(f"{a['caminho']} {wa(a['mensagem'])} 302\n" for a in SITE["atalhos"]), encoding="utf-8")
    shutil.copy(FONTE / "partes" / "_headers", SAIDA / "_headers")

    # Resumo
    print("Site montado em site/:", ", ".join(paginas))
    print("Faixas para 1 peça (Pix):")
    for t in FAIXAS["tamanhos"]:
        linha = []
        for m, cores in (("pla", 1), ("pla", 4), ("silk", 1), ("petg", 1)):
            a, b = preco_simulado(simulador, t, m, cores, 1)
            linha.append(f"{m}{' 2-4 cores' if cores > 1 else ''} {a}-{b}")
        print(f"  {t}: " + " | ".join(linha))


if __name__ == "__main__":
    principal()
