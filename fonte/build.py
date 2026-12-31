#!/usr/bin/env python3
"""Monta o site da Lilla em 3D.

Uso:  python3 fonte/build.py
Lê tudo de fonte/ e escreve o site pronto em site/ (a pasta que vai para o ar).
Precisa de Python 3.9+ e Pillow 11.3+ (pip install pillow) para gerar as fotos.
"""
import base64
import datetime
import hashlib
import json
import math
import re
import shlex
import shutil
import sys
import unicodedata
from html import escape
from pathlib import Path
from urllib.parse import quote

import catalogo

RAIZ = Path(__file__).resolve().parent.parent
FONTE = RAIZ / "fonte"
SAIDA = RAIZ / "site"
CACHE = RAIZ / ".cache" / "img"

SITE = json.loads((FONTE / "site.json").read_text(encoding="utf-8"))
FAIXAS = json.loads((FONTE / "dados" / "faixas.json").read_text(encoding="utf-8"))
CORES = json.loads((FONTE / "dados" / "cores.json").read_text(encoding="utf-8"))
VASOS = json.loads((FONTE / "dados" / "vasos.json").read_text(encoding="utf-8"))["prontos"]
DUVIDAS = json.loads((FONTE / "dados" / "duvidas.json").read_text(encoding="utf-8"))["itens"]
_p = json.loads((FONTE / "dados" / "pecas.json").read_text(encoding="utf-8"))
PECAS, GRUPOS = _p["itens"], _p["grupos"]
POR_SLUG = {p["slug"]: p for p in PECAS}
LOJA = json.loads((FONTE / "dados" / "loja.json").read_text(encoding="utf-8"))
PREVIAS = json.loads((FONTE / "dados" / "previas.json").read_text(encoding="utf-8"))
ABERTA = LOJA["modo"] in ("teste", "ligada")  # desligada: o site fica como antes, só com WhatsApp
VENDE = {k: v for k, v in LOJA["produtos"].items() if not v.get("pausada")} if ABERTA else {}
MEDIDA = {**LOJA.get("sob_medida", {}), "email": LOJA.get("avisos_por_email", False)} if ABERTA else {}  # vaso e chaveiro comprados direto do simulador; email: a privacidade cita quem entrega os e-mails
HOJE = datetime.date.today()

# Larguras geradas para cada foto. AVIF para todos, JPG só para navegador antigo.
LARGURAS = (240, 360, 540, 800, 1080, 1440)
LARGURAS_JPG = (540, 1080)


# ---------------------------------------------------------------- utilidades

def wa(mensagem):
    """Link do WhatsApp com a mensagem já escrita."""
    return f"https://wa.me/{SITE['whatsapp']}?text={quote(mensagem, safe='')}"


def ler(caminho):
    return Path(caminho).read_text(encoding="utf-8")


def hash_curto(dados):
    if isinstance(dados, str):
        dados = dados.encode("utf-8")
    return hashlib.sha256(dados).hexdigest()[:10]


def sem_acento(texto):
    """Como a cor aparece no código do vaso: "Azul-claro" vira "azul-claro", "Lilás" vira "lilas"."""
    return "".join(c for c in unicodedata.normalize("NFD", texto.lower()) if not unicodedata.combining(c))


def reais(valor):
    return f"R$ {int(valor)}" if float(valor).is_integer() else f"R$ {valor:.2f}".replace(".", ",")


def uteis(n):
    return f"{n} dia útil" if n == 1 else f"{n} dias úteis"


def nova(p):
    """Peça que entrou há menos de 45 dias: ganha a etiqueta e vai para o começo da prateleira."""
    return bool(p.get("novo")) and (HOJE - datetime.date.fromisoformat(p["novo"])).days < 45


def endereco(p):
    return p.get("pagina") or f'/pecas/{p["slug"]}/'


def preco_html(p, longo=False):
    if p["slug"] == "vaso":
        return f'<span class="preco">A partir de {reais(faixa_vaso()[0])}</span>'
    if p.get("exemplo"):
        return '<span class="preco preco--orcar">Exemplo</span>'
    if p.get("preco"):
        return f'<span class="preco">{p.get("preco_texto") or reais(p["preco"])}</span>'
    if p.get("tabela"):
        n, a, z = tabela_chaveiro()[0]
        return f'<span class="preco">{n} por R$ {a} a {z}</span>'
    if p.get("sob_medida"):
        return '<span class="preco preco--orcar">Sob medida</span>'
    return f'<span class="preco preco--orcar">{"Preço no WhatsApp" if longo else "Pergunte o preço"}</span>'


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

class Fotos:
    """Gera cada foto em vários tamanhos, com nome versionado, e guarda em .cache para não refazer."""

    def __init__(self):
        try:
            from PIL import Image
        except ImportError:
            sys.exit("Falta o Pillow para gerar as fotos: pip install pillow")
        self.Image = Image
        self.destino = SAIDA / "img"
        self.destino.mkdir(parents=True, exist_ok=True)
        CACHE.mkdir(parents=True, exist_ok=True)
        self.info = {}

    def _gerar(self, origem, chave, largura, formato):
        nome = f"{origem.stem}-{largura}.{chave}.{formato}"
        guardado = CACHE / nome
        if not guardado.exists():
            foto = self.Image.open(origem).convert("RGB")
            if foto.width != largura:
                foto = foto.resize((largura, round(foto.height * largura / foto.width)), self.Image.LANCZOS)
            if formato == "avif":
                foto.save(guardado, "AVIF", quality=62 if largura <= 540 else 58, speed=5)
            else:
                foto.save(guardado, "JPEG", quality=80, optimize=True, progressive=True)
        shutil.copy(guardado, self.destino / nome)
        return f"/img/{nome}"

    def pegar(self, nome):
        if nome in self.info:
            return self.info[nome]
        origem = FONTE / "img" / f"{nome}.jpg"
        if not origem.exists():
            sys.exit(f"Foto não encontrada: fonte/img/{nome}.jpg")
        chave = hash_curto(origem.read_bytes())[:8]
        with self.Image.open(origem) as im:
            larg, alt = im.size
        avif = [(l, self._gerar(origem, chave, l, "avif")) for l in LARGURAS if l <= larg] or [(larg, self._gerar(origem, chave, larg, "avif"))]
        jpg = [(l, self._gerar(origem, chave, l, "jpg")) for l in LARGURAS_JPG if l <= larg] or [(larg, self._gerar(origem, chave, larg, "jpg"))]
        self.info[nome] = {"avif": avif, "jpg": jpg, "larg": larg, "alt": alt}
        return self.info[nome]

    def miniatura(self, nome):
        """Foto pequena da sacola e do painel. Em JPG, porque iPhone e Android mais velhos não abrem AVIF."""
        origem = FONTE / "img" / f"{nome}.jpg"
        return self._gerar(origem, hash_curto(origem.read_bytes())[:8], 160, "jpg")

    def copiar(self, caminho):
        """Arquivo que vai para o site do jeito que está, só com nome versionado."""
        origem = FONTE / "img" / caminho
        if not origem.exists():
            sys.exit(f"Arquivo não encontrado: fonte/img/{caminho}")
        nome = f"{origem.parent.name}-{origem.stem}.{hash_curto(origem.read_bytes())[:8]}{origem.suffix}"
        shutil.copy(origem, self.destino / nome)
        return f"/img/{nome}"

    def tag(self, nome, alt="", tam="(min-width: 900px) 33vw, 90vw", classe="", prioridade=False, ate=None):
        i = self.pegar(nome)
        avif = [x for x in i["avif"] if ate is None or x[0] <= ate] or i["avif"][:1]
        srcset = ", ".join(f"{u} {l}w" for l, u in avif)
        jpgset = ", ".join(f"{u} {l}w" for l, u in i["jpg"])
        w = i["jpg"][-1][0]
        h = round(i["alt"] * w / i["larg"])
        carregar = 'loading="eager" fetchpriority="high"' if prioridade else 'loading="lazy"'
        cl = f' class="{classe}"' if classe else ""
        return (f'<picture{cl}><source type="image/avif" srcset="{srcset}" sizes="{tam}">'
                f'<img src="{i["jpg"][0][1]}" srcset="{jpgset}" sizes="{tam}" width="{w}" height="{h}" '
                f'alt="{escape(alt)}" {carregar} decoding="async"></picture>')

    def capa(self, nome):
        """Imagem de compartilhamento (1200x630), em fonte/capas/<nome>.jpg."""
        origem = FONTE / "capas" / f"{nome}.jpg"
        if not origem.exists():
            origem = FONTE / "capas" / "inicio.jpg"
        chave = hash_curto(origem.read_bytes())[:8]
        final = f"capa-{origem.stem}.{chave}.jpg"
        shutil.copy(origem, self.destino / final)
        return f"/img/{final}"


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
                    vc = FAIXAS["varias_cores"][t] if cores > 1 else {"gramas": (0, 0), "horas": (0, 0)}
                    if cores > 1:
                        trabalho += c["trabalho_varias_cores_min"]
                    fixo = trabalho * minuto - extra
                    coef = []
                    for lote, parte, lucro in ((1.0, 1.0, c["lucro_pct"]),
                                               (c["fator_tempo_lote"], c["fator_varias_cores_lote"], c["lucro_quantidade_pct"])):
                        gramas = g + vc["gramas"][i] * parte
                        horas = (h + vc["horas"][i] * parte) * mat["fator_tempo"] * lote
                        por_peca = (gramas / 1000 * c["kg"][m] + horas * maquina_h) * falhas + extra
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
    """Mesma conta do simulador.js, para conferir e para o preço que aparece sem JavaScript."""
    saida = []
    for b1, a1, b2, a2 in dados["c"][f"{t}|{m}|{1 if cores == 1 else 4}"]:
        bruto = b1 + a1 * n if n < dados["qd"] else b2 + a2 * n
        saida.append(max(dados["minimo"], math.ceil(bruto / dados["arred"] - 1e-9) * dados["arred"]))
    return tuple(saida)


def tabela_chaveiro():
    """Preço do chaveiro com logo em duas cores e argola, por quantidade, com a conta de lote do simulador."""
    c, ch = FAIXAS["custos"], FAIXAS["chaveiro"]
    maquina_h = c["consumo_watts"] / 1000 * c["tarifa_kwh"] + c["impressora_reais"] / c["vida_util_horas"] + c["manutencao_por_hora"]
    minuto = c["hora_trabalho"] / 60
    extra = c["trabalho_por_peca_extra_min"] * minuto
    fixo = (c["trabalho_pedido_min"] + c["trabalho_varias_cores_min"]) * minuto - extra
    linhas = []
    for n in ch["quantidades"]:
        faixa = []
        for g, h in zip(ch["gramas"], ch["horas"]):
            por_peca = (g / 1000 * c["kg"]["pla"] + h * c["fator_tempo_lote"] * maquina_h) * (1 + c["falhas_pct"] / 100) + extra + ch["argola"]
            bruto = (fixo + por_peca * n) * (1 + c["lucro_quantidade_pct"] / 100)
            faixa.append(math.ceil(bruto / c["arredondar_para"] - 1e-9) * c["arredondar_para"])
        linhas.append((n, *faixa))
    return linhas


# ---------------------------------------------------------------- vaso montado no site

VASO_PADRAO = "5-90-50-55-20"  # pétalas, torção, barriga, boca, altura


def conta_vaso():
    """Coeficientes do preço do vaso: a conta do simulador, com as gramas e horas medidas no fatiador."""
    c, v = FAIXAS["custos"], FAIXAS["vaso"]
    maquina_h = c["consumo_watts"] / 1000 * c["tarifa_kwh"] + c["impressora_reais"] / c["vida_util_horas"] + c["manutencao_por_hora"]
    k, falhas = 1 + c["lucro_pct"] / 100, 1 + c["falhas_pct"] / 100
    return {"g": v["gramas"], "h": v["horas"],
            "r": [round(c["trabalho_pedido_min"] / 60 * c["hora_trabalho"] * k, 3), round(c["kg"]["pla"] / 1000 * falhas * k, 4), round(maquina_h * falhas * k, 4)]}


def preco_vaso(n, torcao, barriga, boca, altura):
    """Mesma conta de fonte/js/vaso-forma.js, para o preço que aparece antes de o desenho ligar."""
    b, m, r0 = barriga / 100, boca / 100, 4.5 * (altura / 20) ** .85
    r1, r2 = r0 * (.96 + .8 * b), r0 * (.8 + .24 * b)
    r3, f, c, k = r2 * (.98 + .7 * m), math.pi / n, math.cos(math.pi / n), .44 - .0275 * n
    curva = lambda a, ma, z, mz, t: a * (1 - t) ** 2 * (1 + 2 * t) + ma * t * (1 - t) ** 2 + z * t * t * (3 - 2 * t) - mz * t * t * (1 - t)
    volta = 0
    for i in range(40):
        v = (i + .5) / 40
        r = (curva(r0, 1.25 * (r1 - r0), r1, 0, v / .4) if v < .4 else curva(r1, 0, r2, 0, (v - .4) / .36) if v < .76
             else curva(r2, 0, r3, 1.25 * (r3 - r2), (v - .76) / .24))
        q = 1 - k * (.62 + .38 * v * v * (3 - 2 * v))
        d = (1 - q * q) / (2 * (1 - q * c))
        volta += 2 * n * (r * (1 - d) - .063) * math.atan2(r * q * math.sin(f), r * q * c - r * d) / 40
    p = conta_vaso()
    g = p["g"][0] * volta * altura + p["g"][1] * r0 * r0
    h = altura * (p["h"][0] + p["h"][1] * volta + p["h"][2] * n) + p["h"][3]
    arred = FAIXAS["custos"]["arredondar_para"]
    return math.ceil((p["r"][0] + p["r"][1] * g + p["r"][2] * h) / arred - 1e-9) * arred


def faixa_vaso():
    """Do vaso mais barato ao mais caro que a página deixa montar."""
    todos = [preco_vaso(n, 0, b, m, h) for n in (3, 9) for b in (0, 100) for m in (0, 100) for h in (10, 25)]
    return min(todos), max(todos)


def dados_vaso(fotos, com_link):
    """O que o vaso.js precisa saber: a conta, o WhatsApp e os recortes para quem está sem placa de vídeo. com_link: a forma fica guardada no endereço."""
    recortes = json.loads((FONTE / "dados" / "vaso2d.json").read_text(encoding="utf-8"))  # feito por ferramentas/vaso/fotos.py
    return {"zap": f"https://wa.me/{SITE['whatsapp']}", "conta": conta_vaso(), "link": com_link,
            **{n: {"url": fotos.copiar(f"vaso/{n}.webp"), **recortes[n]} for n in ("mesa", "barra", "cabecote")}}


# ---------------------------------------------------------------- loja

centavos = lambda v: round(v * 100)


def conferir_loja():
    """O preço da loja tem que ser o mesmo da estante, e a loja de verdade não abre sem quem responde por ela."""
    if LOJA["modo"] not in ("desligada", "teste", "ligada"):
        sys.exit("loja.json: modo tem que ser desligada, teste ou ligada")
    for slug, v in LOJA["produtos"].items():
        p = POR_SLUG.get(slug) or sys.exit(f"loja.json: não existe a peça {slug}")
        precos = [o["preco"] for o in v["opcoes"]["lista"]] if "opcoes" in v else [v["preco"]]
        if p.get("preco") not in precos:
            sys.exit(f'{slug}: o preço em pecas.json ({p.get("preco")}) não é o da loja ({precos})')
        if p.get("exemplo") or p.get("sob_medida"):
            sys.exit(f"{slug}: peça de exemplo ou sob medida não vende pelo site")
    faltam = [k for k in ("nome", "documento", "endereco", "email") if not LOJA["vendedor"].get(k)]
    if LOJA["modo"] == "ligada" and faltam:
        sys.exit(f"loja.json: para ligar a loja falta preencher vendedor: {', '.join(faltam)}")


def produtos_loja(fotos):
    """As mesmas peças para o servidor (que cobra) e para o navegador (que mostra)."""
    servidor, navegador = {}, {}
    for slug, v in VENDE.items():
        p = POR_SLUG[slug]
        op = v.get("opcoes") and {"lista": [{"id": o["id"], "nome": o["nome"], "preco": centavos(o["preco"]), "pecas": o["pecas"]} for o in v["opcoes"]["lista"]]}
        preco = centavos(v["preco"]) if "preco" in v else None
        campo = v.get("nome") and {"maximo": v["nome"]["maximo"], "liso": v["nome"]["liso"]}
        selos = v.get("selos") and {s["id"]: s["nome"] for s in v["selos"]["lista"]}
        servidor[slug] = {"slug": slug, "nome": p["nome"], "preco": preco, "pronta": bool(v.get("pronta")), "caixa": v["caixa"], "volume": v["volume"], "gramas": v["gramas"],
                          **({"opcoes": op} if op else {}), **({"campo": campo} if campo else {}), **({"selos": {"lugares": len(v["selos"]["lugares"]), "lista": selos}} if selos else {})}
        navegador[slug] = {"nome": p["nome"], "url": endereco(p), "foto": fotos.miniatura(v["foto"]), "preco": preco, "pronta": bool(v.get("pronta")),
                           **({"opcoes": op["lista"]} if op else {}), **({"campo": campo} if campo else {}), **({"selos": selos} if selos else {})}
    medidas_loja(fotos, servidor, navegador)
    return servidor, navegador


FORMA_VASO = ler(FONTE / "js" / "vaso-forma.js").split("/* Lente longa")[0]  # só a conta, sem a câmera


def medidas_loja(fotos, servidor, navegador):
    """Vaso e chaveiro com nome: os limites, as cores e os preços do simulador, para a sacola mostrar e o servidor cobrar igual."""
    cores = {sem_acento(c["nome"]): {"nome": c["nome"].lower(), "hex": c["hex"], "na": c.get("na", c["nome"].lower())} for c in CORES["pla"]}
    if MEDIDA.get("vaso"):
        reguas = ler(FONTE / "partes" / "vaso.html")
        limites = [[int(x) for x in re.search(rf'name="{n}" min="(\d+)" max="(\d+)"', reguas).groups()] for n in ("n", "tw", "b", "m", "h")]
        v = {"slug": "vaso-sob-medida", "nome": "Vaso montado no site", "medida": "vaso", "preco": None, "pronta": False, "limites": limites, "conta": conta_vaso(), "cores": cores, "padrao": f"{VASO_PADRAO}-lilas"}
        servidor[v["slug"]] = v
        navegador[v["slug"]] = {**v, "url": "/vaso/", "foto": fotos.copiar("vaso/parado.webp")}
    if MEDIDA.get("chaveiro"):
        maximo = int(re.search(r'data-chaveiro-nome maxlength="(\d+)"', ler(FONTE / "partes" / "chaveiro.html")).group(1))
        # a tabela de /brindes/ dá uma faixa para cada quantidade; pelo site vale o maior valor dela
        tabela = [[n, centavos(z)] for n, _, z in tabela_chaveiro()]
        v = {"slug": "chaveiro-com-nome", "nome": "Chaveiro com nome", "medida": "chaveiro", "preco": None, "pronta": False, "maximo": maximo, "tabela": tabela, "teto": tabela[-1][0], "cores": cores}
        # o maior tem 6,8 x 2 x 0,5 cm, mais a argola: 15 cm3 já com a folga do pacote
        servidor[v["slug"]] = {**v, "caixa": 0, "volume": 15, "gramas": max(FAIXAS["chaveiro"]["gramas"])}
        navegador[v["slug"]] = {**v, "url": "/brindes/#nome", "foto": fotos.copiar("chaveiro/parado.webp")}
    alvo, texto = FONTE / "servidor" / "forma.js", "/* Feito por fonte/build.py a partir de fonte/js/vaso-forma.js. Não edite aqui. */\n" + FORMA_VASO + "export { contaVaso };\n"
    if not alvo.exists() or ler(alvo) != texto:
        alvo.write_text(texto, encoding="utf-8")


def dados_servidor(produtos):
    """fonte/servidor/dados.js: o que o servidor da loja precisa saber. Refeito a cada build."""
    d = {"nome": SITE["nome"], "site": SITE["url"], "dominio": SITE["url"].split("//")[1], "modo": LOJA["modo"], "cidade": SITE["cidade"], "uf": SITE["uf"], "cep": LOJA["cep_origem"], "whatsapp": SITE["whatsapp"],
         "vendedor": all(LOJA["vendedor"].get(k) for k in ("nome", "documento", "endereco")), "maximo": LOJA["maximo_por_peca"], "prazo": {"pronta": LOJA["prazo_pronta"], "encomenda": LOJA["prazo_encomenda"]},
         "sinop": {k: centavos(v) for k, v in LOJA["sinop"].items()}, "caixas": LOJA["caixas"], "produtos": produtos}
    texto = "/* Feito por fonte/build.py a partir de fonte/dados/loja.json e pecas.json. Não edite aqui. */\nexport const LOJA = " + json.dumps(d, ensure_ascii=False, indent=1) + ";\n"
    alvo = FONTE / "servidor" / "dados.js"
    if not alvo.exists() or ler(alvo) != texto:
        alvo.write_text(texto, encoding="utf-8")


def dados_navegador(produtos):
    return {"modo": LOJA["modo"], "zap": SITE["whatsapp"], "maximo": LOJA["maximo_por_peca"], "prazo": {"pronta": LOJA["prazo_pronta"], "encomenda": LOJA["prazo_encomenda"]},
            "sinop": {k: centavos(v) for k, v in LOJA["sinop"].items()}, "cidade": SITE["cidade"], "produtos": produtos}


def vendedor(campo):
    """Os dados de quem vende. Na loja em teste, o que falta aparece marcado."""
    v = LOJA["vendedor"].get(campo)
    nomes = {"nome": "nome completo ou razão social", "documento": "CPF ou CNPJ", "endereco": "endereço", "email": "e-mail"}
    return escape(v) if v else f'<mark class="falta">falta preencher: {nomes[campo]}</mark>'


# ---------------------------------------------------------------- vitrine da loja aberta (fonte/js/loja-vitrine.js e fonte/css/loja-vitrine.css)

def falta_escolher(v):
    """O que a pessoa decide antes de pôr na sacola. Vazio: a peça vai direto do cartão, como na foto."""
    return "nome" if v.get("nome") else "kit" if v.get("opcoes") else ""


def preco_cartao(p):
    """O preço que aparece no cartão, em centavos, para ordenar a estante. Peça sem preço fica no fim."""
    if p.get("exemplo"):
        return ""
    return faixa_vaso()[0] * 100 if p["slug"] == "vaso" else centavos(p["preco"]) if p.get("preco") else tabela_chaveiro()[0][1] * 100 if p.get("tabela") else ""


def acao_cartao(p):
    """O botão do cartão da peça que vende pelo site: vai direto para a sacola ou leva à escolha."""
    v = VENDE.get(p["slug"])
    if not v:
        return ""
    falta = falta_escolher(v)
    if falta:
        return f'<div class="peca__acao"><a class="botao botao--cartao" href="{endereco(p)}#comprar" aria-label="Escolher o {falta}: {escape(p["nome"])}">Escolher o {falta}</a></div>'
    item, nota = {"slug": p["slug"]}, ""
    if v.get("selos"):
        nomes = {s["id"]: s["nome"] for s in v["selos"]["lista"]}
        item["selos"] = v["selos"]["inicial"]
        quais = [nomes[i] for i in item["selos"]]
        nota = f'<p class="peca__vai">Selos: {", ".join(quais[:-1])} e {quais[-1]}</p>'
    dados = escape(json.dumps(item, separators=(",", ":")))
    return f'<div class="peca__acao">{nota}<button class="botao botao--cartao botao--cheio" type="button" data-por-direto="{dados}" aria-label="Pôr na sacola: {escape(p["nome"])}">{ICONES["sacola"]}Pôr na sacola</button></div>'


def indice_busca(fotos):
    """O que a busca do topo conhece: só as peças publicadas, com nome, preço, foto pequena e as palavras do texto."""
    saida = []
    for p in PECAS:
        g = GRUPOS[p["grupo"]]
        palavras = re.findall(r"[a-z0-9]{3,}", sem_acento(re.sub(r"<[^>]+>", " ", " ".join((p["nome"], p["curto"], g["nome"], g["titulo"], p["texto"])))))
        saida.append({"s": p["slug"], "nome": p["nome"], "preco": re.sub(r"<[^>]+>", "", preco_html(p)), "foto": fotos.miniatura(p["fotos"][0]["arquivo"]), "url": endereco(p), "tem": " ".join(dict.fromkeys(palavras))})
    return saida


class Vitrine:
    """As partes da loja aberta que as páginas chamam com {% loja_... %}. O Montador herda daqui."""

    def loja_balcao(self):
        """A primeira tela: cada peça que se compra na hora no seu vão, com etiqueta de preço e botão."""
        saida = []
        for i, slug in enumerate(VENDE):
            p = POR_SLUG[slug]
            saida.append(f'<li class="nicho nicho--loja"><a class="nicho__link" href="{endereco(p)}"><span class="nicho__vao">'
                         + self.fotos.tag(VENDE[slug]["foto"], p["fotos"][0]["alt"], "(min-width: 1000px) 190px, (min-width: 700px) 30vw, 45vw", "nicho__foto", i < 2, 540)
                         + f'</span><span class="nicho__etiqueta"><span class="nicho__nome">{p["curto"]}</span><span class="nicho__preco">{p.get("preco_texto") or reais(p["preco"])}</span></span></a>{acao_cartao(p)}</li>')
        return "\n".join(saida)

    def loja_menu(self):
        """As prateleiras no topo e no menu do celular."""
        return '<li><a href="/pecas/#comprar">Compra na hora</a></li>' + "".join(f'<li><a href="/pecas/#{g}">{v["nome"]}</a></li>' for g, v in GRUPOS.items() if self.do_grupo(g))

    def loja_nomes(self):
        """As peças com nome gravado, juntas: a pessoa escreve uma vez e vê o nome em todas (fonte/js/nome.js pinta)."""
        saida = []
        for slug, v in VENDE.items():
            if not v.get("nome"):
                continue
            p, c = POR_SLUG[slug], v["nome"]
            dados = escape(json.dumps({"peca": c["previa"], **PREVIAS[c["previa"]]}, ensure_ascii=False, separators=(",", ":")))
            saida.append(f'<li class="grava"><figure class="previa-nome" data-previa="{dados}">' + self.fotos.tag(f'previa-nome-{c["previa"]}', "", "(min-width: 900px) 380px, 92vw")
                         + f'<canvas aria-hidden="true"></canvas></figure><div class="grava__etiqueta"><h3 class="grava__nome">{p["nome"]}</h3><span class="preco">{reais(v["preco"])}</span></div>'
                         f'<a class="botao botao--cartao" href="{endereco(p)}#comprar" aria-label="Escolher: {escape(p["nome"])}">Escolher</a></li>')
        return "\n".join(saida)


# ---------------------------------------------------------------- modelos

def msg_peca(p):
    if p.get("mensagem"):
        return p["mensagem"]
    if p.get("exemplo"):
        return f"Olá! Vi no site a peça \"{p['nome']}\" e quero algo parecido."
    if p.get("preco"):
        return f"Olá! Vi no site e quero {p['artigo']} {p['nome']}, de {reais(p['preco'])}."
    if p.get("tabela"):
        return "Olá! Vim pelo site da Lilla em 3D e quero chaveiros com a minha logo."
    if p.get("sob_medida"):
        return f"Olá! Vi no site a peça \"{p['nome']}\" e quero um na minha medida."
    return f"Olá! Vi no site a peça \"{p['nome']}\". Quanto fica?"


def msg_outra(p):
    return f"Olá! Vi no site a peça \"{p['nome']}\" e quero em outra cor ou outro tamanho."


def msg_frete(p):
    return f"Olá! Vi no site a peça \"{p['nome']}\" e quero saber o frete. O meu CEP é: "


def fatos_peca(p):
    """Linhas da ficha: tamanho, material, prazo, entrega e pagamento."""
    pronta = bool(p.get("preco"))
    v = VENDE.get(p["slug"])
    if v:
        n = LOJA["prazo_pronta"] if v.get("pronta") else LOJA["prazo_encomenda"]
        linhas = [
            ("regua", f'{p["medida"]}, como na foto.') if p.get("medida") else None,
            ("cores", f'{p["material"]}. Quer em outra cor? <a href="{wa(msg_outra(p))}">Peça no WhatsApp</a>.'),
            ("calendario", f'Pronta entrega: sai em até {uteis(n)}.' if v.get("pronta") else f'Feita para você: sai em até {uteis(n)}.'),
            ("caminhao", f'Mandamos pelos Correios para todo o Brasil. Em {SITE["cidade"]}, entregamos ou você retira.'),
            ("cartao", "Pix ou cartão, pelo Mercado Pago."),
            ("volta", 'Você tem 7 dias para desistir, contados da entrega. <a href="/trocas-e-devolucoes/">Como funciona</a>.'),
        ]
        return "\n".join(f"<li>{ICONES[i]}<span>{t}</span></li>" for i, t in filter(None, linhas))
    linhas = [
        ("regua", f'{p["medida"]}, como na foto.') if p.get("medida") else None,
        ("cores", f'{p["material"]}. Fazemos também <a href="/#cores">em outra cor</a>.') if pronta
        else ("cores", f'Escolha <a href="/#cores">a cor</a> e o tamanho. Até quatro cores na mesma peça.'),
        ("calendario", "O prazo vai junto com o pedido, antes de você fechar.") if pronta
        else ("olho", "Você vê o preço, o prazo e a prévia antes de imprimir."),
        ("caminhao", f'<strong>Enviamos para todo o Brasil.</strong> <a href="{wa(msg_frete(p))}">Pergunte o frete</a>. Em Sinop, entregamos ou você retira.'),
        ("moeda", "Pix, cartão ou o que for melhor para você."),
    ]
    return "\n".join(f"<li>{ICONES[i]}<span>{t}</span></li>" for i, t in filter(None, linhas))


class Montador(Vitrine):
    def __init__(self, fotos, simulador):
        self.fotos = fotos
        self.simulador = simulador

    def foto(self, args):
        op = dict(a.split("=", 1) for a in args[1:] if "=" in a)
        return self.fotos.tag(args[0], op.get("alt", ""), op.get("tam", "(min-width: 900px) 33vw, 90vw"),
                              op.get("classe", ""), op.get("prioridade") == "1", int(op["ate"]) if op.get("ate") else None)

    def nicho(self, args):
        """Um vão da estante da página inicial, com a etiqueta de preço embaixo."""
        p = POR_SLUG[args[0]]
        op = dict(a.split("=", 1) for a in args[1:] if "=" in a)
        f = p["fotos"][0]
        preco = f'<span class="nicho__preco">{p.get("preco_texto") or reais(p["preco"])}</span>' if p.get("preco") else '<span class="nicho__preco nicho__preco--orcar">Pergunte o preço</span>'
        return (f'<li class="nicho"><a class="nicho__link" href="{endereco(p)}"><span class="nicho__vao">'
                + self.fotos.tag(op.get("foto", f["arquivo"]), op.get("alt", f["alt"]), "(min-width: 700px) 190px, 30vw", "nicho__foto", False, 540)
                + f'</span><span class="nicho__etiqueta"><span class="nicho__nome">{p["curto"]}</span>{preco}</span></a></li>')

    def vasos_prontos(self):
        """A prateleira de vasos da página /vaso/: cada um abre no palco, para a pessoa mudar o que quiser."""
        saida = []
        for v in VASOS:
            *forma, altura, cor = re.match(r"(\d+)-(\d+)-(\d+)-(\d+)-(\d+)-([a-z-]+)$", v["codigo"]).groups()
            nome_cor = next(c["nome"] for c in CORES["pla"] if sem_acento(c["nome"]) == cor).lower()
            saida.append(
                f'<li class="nicho nicho--vaso" style="--fundo:{v["fundo"]}"><a class="nicho__link" href="#{v["codigo"]}" data-vaso-pronto><span class="nicho__vao">'
                f'<img src="{self.fotos.copiar("vaso/" + v["id"] + ".webp")}" alt="Prévia do vaso {v["nome"]}, na cor {nome_cor}" width="400" height="400" loading="lazy" decoding="async"></span>'
                f'<span class="nicho__etiqueta"><span class="nicho__nome">{v["nome"]}</span><span class="nicho__linha">{altura} cm, {nome_cor}</span>'
                f'<span class="nicho__preco">{reais(preco_vaso(*map(int, forma), int(altura)))}</span></span></a></li>')
        return "\n".join(saida)

    def cartao(self, p, tam="(min-width: 1100px) 280px, (min-width: 700px) 30vw, 45vw", titulo="h3"):
        f = p["fotos"][0]
        vende = p["slug"] in VENDE
        ordem = f' data-slug="{p["slug"]}" data-valor="{preco_cartao(p)}" data-novo="{p.get("novo", "")}"' if ABERTA else ""
        return (f'<li class="peca" data-grupo="{p["grupo"]}"{" data-vende" if vende else ""}{ordem}><a class="peca__link" href="{endereco(p)}">'
                + self.fotos.tag(f["arquivo"], f["alt"], tam, "peca__foto", False, 1080)
                + ('<span class="peca__nova">Nova</span>' if nova(p) else "")
                + f'<div class="peca__etiqueta"><{titulo} class="peca__nome">{p["nome"]}</{titulo}>{preco_html(p)}</div></a>{acao_cartao(p)}</li>')

    def cartoes(self, quais, titulo="h3"):
        if quais == "todas":
            itens = PECAS
        elif quais in GRUPOS:
            itens = self.do_grupo(quais)
        elif quais.startswith("menos:"):
            fora = quais[6:].split(",")
            itens = [p for p in PECAS if p["grupo"] not in fora]
        else:
            itens = [POR_SLUG[s] for s in quais.split(",")]
        return "\n".join(self.cartao(p, titulo=titulo) for p in itens)

    def do_grupo(self, g):
        """As peças de uma prateleira: primeiro as novas, no fim as que servem só de exemplo."""
        return sorted((p for p in PECAS if p["grupo"] == g), key=lambda p: (bool(p.get("exemplo")), not nova(p)))

    def prateleiras(self):
        """A estante de /pecas/ separada por tipo, na ordem dos grupos em pecas.json. O vão vazio só aparece quando sobra lugar na fileira."""
        vaga = (f'<li class="vaga"><a class="vaga__link" href="#ideia"><span class="vaga__vao">{ICONES["mais"]}</span>'
                '<span class="peca__etiqueta"><span class="peca__nome">A sua ideia</span><span class="preco">R$ ?</span></span></a></li>')
        return "\n".join(
            f'<section class="tipo" data-grupo="{g}" aria-labelledby="tipo-{g}"><div class="tipo__cabeca"><h2 class="tipo__nome" id="tipo-{g}">{v["titulo"]}</h2><p class="tipo__texto">{v["texto"]}</p></div>'
            f'<ul class="grade-pecas">{self.cartoes(g, "h3")}{vaga}</ul></section>' for g, v in GRUPOS.items() if self.do_grupo(g))

    def filtros(self):
        return '<button type="button" class="filtro" data-filtro="" aria-pressed="true">Todas</button>' + ('<button type="button" class="filtro" data-filtro="comprar" aria-pressed="false">Compra na hora</button>' if VENDE else "") + "".join(
            f'<button type="button" class="filtro" data-filtro="{g}" aria-pressed="false">{v["nome"]}</button>' for g, v in GRUPOS.items() if self.do_grupo(g))

    def tipos(self, args):
        """Portas da página inicial, uma por tipo: grupo=foto grupo=foto..."""
        saida = []
        for a in args:
            g, foto = a.split("=", 1)
            n = len(self.do_grupo(g))
            saida.append(f'<li><a class="tipo-porta" href="/pecas/#{g}">' + self.fotos.tag(foto, "", "(min-width: 900px) 270px, 45vw", "tipo-porta__foto", False, 800)
                         + f'<span class="tipo-porta__nome">{GRUPOS[g]["titulo"]}</span><span class="tipo-porta__conta">{n} {"peça" if n == 1 else "peças"}</span></a></li>')
        return "\n".join(saida)

    def compra(self, p):
        """O formulário de compra da página da peça: opção, nome, selos, quantidade e frete."""
        v, partes = VENDE[p["slug"]], []
        if v.get("nome"):
            c = v["nome"]; a = PREVIAS[c["previa"]]
            dados = escape(json.dumps({"peca": c["previa"], **a}, ensure_ascii=False, separators=(",", ":")))
            partes.append(
                f'<figure class="previa-nome" data-previa="{dados}">' + self.fotos.tag(f'previa-nome-{c["previa"]}', "", "(min-width: 1000px) 480px, 92vw")
                + '<canvas aria-hidden="true"></canvas><figcaption>Simulação do nome na peça.</figcaption></figure>'
                f'<div class="campo"><div class="campo__cima"><label class="campo__rotulo" for="c-nome">{c["rotulo"]}</label><span class="campo__conta" data-letras aria-hidden="true"></span></div>'
                f'<input class="campo__entrada campo__entrada--nome" id="c-nome" name="nome" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" placeholder="{c["exemplo"]}" aria-describedby="c-nome-dica">'
                f'<p class="campo__dica" id="c-nome-dica" data-nome-dica data-normal="Sai em maiúsculas, do jeito que está escrito aqui. Até {c["maximo"]} letras." aria-live="polite">Sai em maiúsculas, do jeito que está escrito aqui. Até {c["maximo"]} letras.</p>'
                f'<label class="marca-caixa"><input type="checkbox" name="liso"><span>{c["liso"]}</span></label></div>')
        if v.get("opcoes"):
            o = v["opcoes"]
            partes.append(f'<fieldset class="campo"><legend class="campo__rotulo">{o["titulo"]}</legend><div class="kits">' + "".join(
                f'<label class="kit"><input type="radio" name="opcao" value="{x["id"]}"{" checked" if x["id"] == o["inicial"] else ""}><span class="kit__caixa"><span class="kit__nome">{x["nome"]}</span><span class="kit__preco">{reais(x["preco"])}</span></span></label>'
                for x in o["lista"]) + "</div></fieldset>")
        if v.get("selos"):
            s = v["selos"]
            partes.append(f'<fieldset class="campo"><legend class="campo__rotulo">{s["titulo"]}</legend><div class="selos">' + "".join(
                f'<label class="selo"><span class="selo__disco" aria-hidden="true">{ICONES["selo-" + s["inicial"][i]]}</span><span class="sr">{lugar}</span><select class="campo__entrada" name="selo">'
                + "".join(f'<option value="{x["id"]}"{" selected" if x["id"] == s["inicial"][i] else ""}>{x["nome"]}</option>' for x in s["lista"]) + "</select></label>"
                for i, lugar in enumerate(s["lugares"])) + "</div></fieldset>")
        inicial = next((x["preco"] for x in v["opcoes"]["lista"] if x["id"] == v["opcoes"]["inicial"]), 0) if v.get("opcoes") else v["preco"]
        return (f'<form class="compra" id="comprar" data-compra="{p["slug"]}" novalidate>' + "".join(partes)
                + f'<div class="compra__fechar"><div class="qtd" role="group" aria-label="Quantidade"><button type="button" data-menos aria-label="Tirar uma" disabled>{ICONES["menos"]}</button><output>1</output><button type="button" data-mais aria-label="Pôr mais uma">{ICONES["mais"]}</button></div>'
                f'<button class="botao botao--primario" type="submit">Comprar<span class="compra__total" data-total>{reais(inicial)}</span></button></div>'
                f'<button class="botao botao--contorno botao--largo" type="button" data-por>{ICONES["sacola"]}Pôr na sacola</button>'
                '<p class="aviso-erro" role="alert" hidden></p>'
                f'<noscript><p class="aviso-erro">Para comprar pelo site, ligue o JavaScript do navegador. Ou peça pelo WhatsApp, aqui embaixo.</p></noscript></form>'
                f'<form class="calcula" data-frete novalidate><label class="campo__rotulo" for="c-cep">Quanto fica a entrega?</label><div class="calcula__linha"><input class="campo__entrada" id="c-cep" name="cep" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="9" placeholder="Seu CEP"><button class="botao botao--contorno botao--pequeno" type="submit">Calcular</button></div>'
                '<div data-frete-saida aria-live="polite"></div></form>'
                f'<p class="compra__zap"><a class="link-forte" href="{wa(msg_peca(p))}">Prefiro combinar pelo WhatsApp</a></p>')

    def duvidas(self, qual):
        ids = qual.split(",")
        itens = [{**d, "resposta": d["resposta_loja"]} if ABERTA and d.get("resposta_loja") else d for d in DUVIDAS if ABERTA or not d.get("loja")]
        itens = [d for d in itens if qual == "todas" or (qual == "inicio" and d.get("inicio")) or d["id"] in ids]
        return "\n".join(
            f'<details class="sanfona" id="duvida-{d["id"]}"><summary class="sanfona__pergunta">{d["pergunta"]}'
            f'<span class="sanfona__icone" aria-hidden="true"></span></summary>'
            f'<div class="sanfona__resposta"><p>{d["resposta"]}</p></div></details>' for d in itens)

    def paleta(self, marcada, grupo="cor"):
        """As cores como botões de escolha: na seção "Escolha a cor", no vaso e no chaveiro."""
        return "\n".join(
            f'<label class="tinta"><input type="radio" name="{grupo}" value="{c["hex"]}" data-na="{c.get("na", c["nome"].lower())}"{" checked" if c["nome"] == marcada else ""}>'
            f'<span class="tinta__bola" style="--tinta:{c["hex"]}"></span><span class="tinta__nome">{c["nome"]}</span></label>'
            for c in CORES["pla"])

    def vitrine(self):
        """As peças que mudam de cor: a luz em cinza (pintada por fonte/js/cores.js) e o vão com a sombra."""
        saida = []
        for i, v in enumerate(CORES["vitrine"]):
            p = POR_SLUG[v["peca"]]
            fundo = self.fotos.pegar(f'cor-{v["id"]}')["jpg"][0][1]
            saida.append(f'<label class="chip"><input type="radio" name="peca" value="{v["id"]}" data-nome="{escape(v["rotulo"])}" data-pedido="{p.get("artigo", "a")} {escape(p["nome"])}"'
                         f' data-luz="{self.fotos.copiar("tons/" + v["id"] + ".webp")}" data-fundo="{fundo}"{" checked" if i == 0 else ""}><span>{v.get("botao", v["rotulo"])}</span></label>')
        return "\n".join(saida)

    def tag(self, conteudo, ctx):
        conteudo = re.sub(r"\{\{\s*(\w+)\s*\}\}", lambda m: str(ctx[m.group(1)]), conteudo)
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
        if nome == "nicho":
            return self.nicho(shlex.split(resto))
        if nome in ("loja_balcao", "loja_menu", "loja_nomes"):
            return getattr(self, nome)()
        if nome == "pecas":
            args = resto.split()
            return self.cartoes(args[0] if args else "todas", args[1] if len(args) > 1 else "h3")
        if nome == "prateleiras":
            return self.prateleiras()
        if nome == "filtros":
            return self.filtros()
        if nome == "tipos":
            return self.tipos(resto.split())
        if nome == "icone":
            if resto not in ICONES:
                sys.exit(f"Ícone não encontrado: {resto}")
            return ICONES[resto]
        if nome == "duvidas":
            return self.duvidas(resto or "inicio")
        if nome == "paleta":
            return self.paleta(resto)
        if nome == "tintas":
            grupo, marcada = resto.split(" ", 1)
            return self.paleta(marcada, grupo)
        if nome == "vitrine":
            return self.vitrine()
        if nome == "total_pecas":
            return str(len(PECAS))
        if nome == "vendedor":
            return vendedor(resto)
        if nome == "copia":
            return self.fotos.copiar(resto)
        if nome == "precos_loja":
            return catalogo.linhas_preco(resto, VENDE, POR_SLUG, reais, endereco)
        if nome == "prazo":
            return uteis(LOJA["prazo_" + resto])
        if nome == "bolinhas":
            n = int(resto)
            bolas = "".join('<i class="cheia"></i>' if i < n else "<i></i>" for i in range(3))
            return f'<span class="bolinhas" role="img" aria-label="{n} de 3">{bolas}</span>'
        if nome == "faixa":
            t, m, cores, n = resto.split()
            a, b = preco_simulado(self.simulador, t, m, int(cores), int(n))
            return reais(a) if a == b else f"{reais(a)} a {reais(b)}"
        if nome == "ate_cm":
            return str(FAIXAS["tamanhos"][resto]["ate_cm"])
        if nome == "tabela_chaveiro":
            cada = lambda v: f"{v:.2f}".replace(".", ",")
            return "\n".join(f'<tr><th scope="row">{n}</th><td>R$ {a} a {z}</td><td>R$ {cada(a / n)} a {cada(z / n)}</td></tr>' for n, a, z in tabela_chaveiro())
        if nome == "lotes_chaveiro":
            return "".join(f'<label class="kit"><input type="radio" name="lote" value="{n}"{" checked" if i == 0 else ""}><span class="kit__caixa"><span class="kit__nome">{n}</span><span class="kit__preco">{reais(z)}</span></span></label>' for i, (n, _, z) in enumerate(tabela_chaveiro()))
        if nome == "minimo_chaveiro":
            return str(FAIXAS["chaveiro"]["quantidades"][0])
        if nome == "dados_vaso":
            return escape(json.dumps(dados_vaso(self.fotos, resto == "link"), ensure_ascii=False, separators=(",", ":")))
        if nome == "dados_chaveiro":
            return escape(json.dumps({"zap": f"https://wa.me/{SITE['whatsapp']}"}, separators=(",", ":")))
        if nome == "chaveiro_parado":
            return self.fotos.copiar("chaveiro/parado.webp")
        if nome == "preco_vaso":
            return reais(preco_vaso(*map(int, (resto or VASO_PADRAO).split("-"))))
        if nome == "vasos_prontos":
            return self.vasos_prontos()
        if nome == "vaso_parado":
            return self.fotos.copiar("vaso/parado.webp")
        if nome == "dados_simulador":
            js = json.dumps(self.simulador, ensure_ascii=False, separators=(",", ":"))
            return f'<script type="application/json" id="dados-simulador">{js}</script>'
        sys.exit(f"Marcação desconhecida: {{% {conteudo} %}}")

    def montar(self, texto, ctx):
        # {% se_loja %} ... {% senao %} ... {% fim %}: um texto com a loja aberta, outro (ou nada) com ela desligada. se_loja vaso e se_loja chaveiro olham também a chave sob_medida; se_loja email, a avisos_por_email
        texto = re.sub(r"\{%\s*se_loja(?:\s+(\w+))?\s*%\}(.*?)(?:\{%\s*senao\s*%\}(.*?))?\{%\s*fim\s*%\}", lambda m: m.group(2) if ABERTA and (not m.group(1) or MEDIDA.get(m.group(1))) else m.group(3) or "", texto, flags=re.S)
        texto = re.sub(r"\{%(.*?)%\}", lambda m: self.tag(m.group(1), ctx), texto, flags=re.S)

        def var(m):
            chave = m.group(1)
            if chave not in ctx:
                sys.exit(f"Variável sem valor: {{{{{chave}}}}}")
            return str(ctx[chave])
        return re.sub(r"\{\{\s*([\w]+)\s*\}\}", var, texto)


FAIXA_TESTE = ('<aside class="faixa-teste" aria-label="Aviso"><p><strong>Loja em teste.</strong> Nenhum pedido aqui é de verdade e nada é cobrado. <a href="/painel/">Ver o painel de pedidos</a></p></aside>')
BOTAO_SACOLA = f'<button class="topo__sacola" type="button" data-abrir-sacola data-n="0" aria-label="Abrir a sacola" hidden>{ICONES["sacola"]}<span class="topo__sacola-nome">Sacola</span> <span class="topo__conta" data-conta aria-hidden="true">0</span></button>'
RODAPE_LOJA = ('<ul class="rodape__links rodape__loja" aria-label="Sobre a compra"><li><a href="/pedido/">Acompanhar pedido</a></li><li><a href="/entrega-e-prazos/">Entrega e prazos</a></li>'
               '<li><a href="/trocas-e-devolucoes/">Trocas e devoluções</a></li><li><a href="/privacidade/">Privacidade</a></li></ul>')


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


# ---------------------------------------------------------------- dados estruturados

def ld(bloco):
    return '<script type="application/ld+json">' + json.dumps(bloco, ensure_ascii=False).replace("</", "<\\/") + "</script>"


def ld_negocio(capa):
    return {
        "@type": "LocalBusiness", "@id": SITE["url"] + "/#negocio",
        "name": SITE["nome"], "url": SITE["url"] + "/", "image": SITE["url"] + capa,
        "logo": SITE["url"] + "/icone-512.png",
        "description": "Impressão 3D sob encomenda em Sinop, MT, com envio para todo o Brasil: presentes, utilidades para a casa, peças de reposição e brindes.",
        "telephone": "+55 66 99209-6109", "priceRange": "R$",
        "areaServed": [{"@type": "City", "name": "Sinop, MT"}, {"@type": "Country", "name": "Brasil"}],
        "address": {"@type": "PostalAddress", "addressLocality": SITE["cidade"], "addressRegion": SITE["uf"], "addressCountry": "BR"},
        "hasMap": SITE["mapa"],
        "sameAs": [f"https://www.instagram.com/{SITE['instagram']}/", SITE["mapa"]],
    }


def ld_migalhas(itens):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE["url"] + u} for i, (n, u) in enumerate(itens)]}


def ld_faq(itens):
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": d["pergunta"],
         "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", d["resposta"])}} for d in itens]}


def ld_produto(p, url, imagens, fotos):
    bloco = {"@type": "Product", "@id": url + "#peca", "name": p["nome"], "description": f'{p["texto"]} {p["detalhe"]}',
             "image": imagens, "url": url, "brand": {"@type": "Brand", "name": SITE["nome"]}, "category": GRUPOS[p["grupo"]]["titulo"]}
    v = VENDE.get(p["slug"])
    if v:
        return catalogo.ld_compra(bloco, p, v, SITE, LOJA, fotos)
    if p.get("preco"):
        bloco["offers"] = {"@type": "Offer", "url": url, "price": f'{p["preco"]:.2f}', "priceCurrency": "BRL",
                           "availability": "https://schema.org/InStock", "itemCondition": "https://schema.org/NewCondition",
                           "seller": {"@id": SITE["url"] + "/#negocio"}}
    elif p.get("tabela"):
        lotes = tabela_chaveiro()
        bloco["offers"] = {"@type": "AggregateOffer", "url": url, "lowPrice": f"{lotes[0][1]}.00", "highPrice": f"{lotes[-1][2]}.00",
                           "offerCount": len(lotes), "priceCurrency": "BRL", "availability": "https://schema.org/InStock"}
    return bloco


def minificar_css(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = re.sub(r"\s+", " ", css)
    css = re.sub(r"\s*([{};,>])\s*", r"\1", css)
    return css.replace(";}", "}").strip() + "\n"


def enxugar_js(js):
    """Tira recuo e comentário que ocupa a linha inteira. Não mexe no resto, para não quebrar texto nem endereço."""
    js = re.sub(r"(?ms)^[ \t]*/\*.*?\*/[ \t]*\n", "", js)
    js = re.sub(r"(?m)^[ \t]*//.*\n", "", js)
    return re.sub(r"(?m)^[ \t]+", "", re.sub(r"\n{2,}", "\n", js))


# ---------------------------------------------------------------- montagem

def principal():
    if SAIDA.exists():
        shutil.rmtree(SAIDA)
    SAIDA.mkdir()

    fotos = Fotos()
    simulador = dados_simulador()
    conferir_loja()
    no_servidor, no_navegador = produtos_loja(fotos)
    dados_servidor(no_servidor)

    # Fontes, ícones e arquivos com nome versionado (cache longo no navegador).
    fontes = {}
    (SAIDA / "fonts").mkdir()
    for f in sorted((FONTE / "fontes").iterdir()):
        nome = f"{f.stem}.{hash_curto(f.read_bytes())[:8]}.woff2" if f.suffix == ".woff2" else f.name
        shutil.copy(f, SAIDA / "fonts" / nome)
        fontes[f"/fonts/{f.name}"] = f"/fonts/{nome}"

    def com_fontes(texto):
        for a, b in fontes.items():
            texto = texto.replace(a, b)
        return texto

    for arquivo in sorted((FONTE / "icones").glob("*")):
        shutil.copy(arquivo, SAIDA / arquivo.name)
    css = minificar_css(com_fontes(ler(FONTE / "css" / "lilla.css") + ("".join(ler(f) for f in sorted((FONTE / "css").glob("loja*.css"))) if ABERTA else "")))
    # O vaso e o chaveiro usam a mesma base 3D: cada página leva um arquivo só, com as duas partes dentro.
    base_3d = ler(FONTE / "js" / "palco3d.js")
    com_base = lambda *nomes: enxugar_js("(() => {\n'use strict';\n" + base_3d + "".join(ler(FONTE / "js" / n) for n in nomes) + "})();\n")
    arquivos = {
        "css": ("css/lilla", css, "css"),
        "js_site": ("js/site", ler(FONTE / "js" / "site.js"), "js"),
        "js_sim": ("js/simulador", ler(FONTE / "js" / "simulador.js"), "js"),
        "js_cores": ("js/cores", ler(FONTE / "js" / "cores.js"), "js"),
        "js_vaso": ("js/vaso", com_base("vaso-forma.js", "vaso2d.js", "vaso.js"), "js"),
        "js_chaveiro": ("js/chaveiro", com_base("chaveiro.js"), "js"),
    }
    if ABERTA:
        em_js = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
        icones_js = {n: ICONES[n] for n in ("menos", "mais", "lixeira", "fechar", "check", "qr", "cartao", "copiar", "local", "caminhao", "casa", "mensagem", "relogio", "sacola", "cadeado", "selo-tv", "selo-ar", "selo-som", "selo-luz")}
        arquivos["js_loja"] = ("js/loja", enxugar_js(ler(FONTE / "js" / "loja.js").replace("__DADOS__", em_js(dados_navegador(no_navegador))).replace("__ICONES__", em_js(icones_js))), "js")
        arquivos["css_compra"] = ("css/compra", minificar_css(ler(FONTE / "css" / "compra.css")), "css")
        # loja-*.js, finalizar-*.js, pedido-*.js, loja-*.css e compra-*.css entram depois do arquivo principal; painel-*.js entra antes.
        junto = lambda pasta, n: "".join("\n" + ler(f) for f in sorted((FONTE / pasta).glob(f"{n}-*.{pasta}")))
        for n in ("nome", "finalizar", "pedido"):
            arquivos[f"js_{n}"] = (f"js/{n}", enxugar_js(ler(FONTE / "js" / f"{n}.js") + junto("js", n)), "js")
        arquivos["js_painel"] = ("js/painel", enxugar_js(junto("js", "painel") + "\n" + ler(FONTE / "js" / "painel.js")), "js")
        arquivos["js_loja"] = (arquivos["js_loja"][0], arquivos["js_loja"][1] + enxugar_js(junto("js", "loja").replace("__FORMA_VASO__", FORMA_VASO)), "js")
        arquivos["css_compra"] = (arquivos["css_compra"][0], arquivos["css_compra"][1] + minificar_css(junto("css", "compra")), "css")
        arquivos["js_loja"] = ("js/loja", arquivos["js_loja"][1].replace("__INDICE__", em_js(indice_busca(fotos))), "js")
    nomes = {}
    for chave, (caminho, conteudo, tipo) in arquivos.items():
        nomes[chave] = f"/{caminho}.{hash_curto(conteudo)}.{tipo}"
        destino = SAIDA / nomes[chave].lstrip("/")
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(conteudo, encoding="utf-8")

    montador = Montador(fotos, simulador)
    base = com_fontes(ler(FONTE / "partes" / "base.html"))
    paginas = []
    reg_arq = FONTE / "dados" / "lastmod.json"
    datas = json.loads(reg_arq.read_text(encoding="utf-8")) if reg_arq.exists() else {}
    scripts_soltos = set()

    def publicar(meta, corpo, id_pagina, blocos):
        caminho = meta["caminho"]
        ctx = {k: v for k, v in SITE.items() if isinstance(v, str)}
        ctx.update(meta)
        capa = fotos.capa(meta.get("capa", "inicio"))
        ctx.update({
            "id": id_pagina,
            "ano": str(HOJE.year),
            "url_pagina": SITE["url"] + caminho,
            "capa": capa,
            "wa_padrao": wa(meta.get("mensagem") or SITE["msg_padrao"]),
            "css": nomes["css"],
            "js_site": nomes["js_site"],
            "css_extra": f'<link rel="stylesheet" href="{nomes["css_compra"]}">' if meta.get("estilo") == "compra" else "",
            "faixa_teste": FAIXA_TESTE if LOJA["modo"] == "teste" else "",
            "botao_sacola": BOTAO_SACOLA if ABERTA else "",
            "rodape_loja": RODAPE_LOJA if ABERTA else "",
            "js_extra": "".join(f'<script src="{nomes[js]}" defer></script>' for js, campo in ((("js_loja", "caminho"), ("js_nome", "previa"), ("js_finalizar", "finalizar"), ("js_pedido", "acompanhar"), ("js_painel", "painel")) if ABERTA else ()) if campo == "caminho" or meta.get(campo) == "sim")
                        + "".join(f'<script src="{nomes[js]}" defer></script>' for js, campo in (("js_vaso", "vaso"), ("js_chaveiro", "chaveiro"), ("js_sim", "simulador"), ("js_cores", "cores")) if meta.get(campo) == "sim"),
            "cor_tema": "#2A0A1A" if meta.get("topo") == "noite" else "#CDBADD",
            "classe_topo": " topo--noite" if meta.get("topo") == "noite" else "",
            "robos": '<meta name="robots" content="noindex">' if meta.get("indexar") == "nao" else "",
            "classe_corpo": meta.get("classe", ""),
            "tipo_og": meta.get("tipo_og", "website"),
            "preco_og": meta.get("preco_og", ""),
        })
        for item in ("inicio", "pecas", "vaso", "religiosos", "presentes", "materiais", "reposicao", "brindes", "como-pedir"):
            ctx["atual_" + item.replace("-", "_")] = ' aria-current="page"' if id_pagina == item else ""
        ctx["conteudo"] = montador.montar(corpo, ctx)
        ctx["chamada"] = "" if meta.get("chamada") == "nao" else montador.montar(ler(FONTE / "partes" / "chamada.html"), ctx)
        grafo = [ld_negocio(fotos.capa("inicio"))] + blocos
        ctx["ld_json"] = "" if meta.get("indexar") == "nao" else ld({"@context": "https://schema.org", "@graph": grafo})
        html = montador.montar(base, ctx)
        html = re.sub(r"\n\s*\n+", "\n", html)
        if meta.get("painel") == "sim":
            html = html.replace('<link rel="manifest" href="/site.webmanifest">', '<link rel="manifest" href="/painel.webmanifest">\n<meta name="apple-mobile-web-app-title" content="Lilla pedidos">')
        if "{{" in html or "{%" in html:
            sys.exit(f"Sobrou marcação sem trocar em {caminho}")
        for s in re.findall(r"<script>(.*?)</script>", html, re.S):
            scripts_soltos.add("'sha256-" + base64.b64encode(hashlib.sha256(s.encode("utf-8")).digest()).decode() + "'")
        destino = SAIDA / ("404.html" if caminho == "/404.html" else caminho.strip("/") + "/index.html" if caminho != "/" else "index.html")
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(html, encoding="utf-8")
        if meta.get("indexar") != "nao":
            paginas.append(caminho)
            marca = hash_curto(meta["titulo"] + meta["descricao"] + ctx["conteudo"])
            if datas.get(caminho, {}).get("marca") != marca:
                datas[caminho] = {"marca": marca, "data": HOJE.isoformat()}

    # Páginas de fonte/paginas
    for arquivo in sorted((FONTE / "paginas").glob("*.html")):
        meta, corpo = ler_pagina(arquivo)
        if ABERTA:  # titulo_loja, topo_loja...: valem no lugar do campo de mesmo nome com a loja aberta
            meta.update({k[:-5]: v for k, v in meta.items() if k.endswith("_loja")})
        if meta.get("loja") == "sim" and not ABERTA or meta.get("loja") == "teste" and LOJA["modo"] != "teste":
            continue
        if ABERTA:  # titulo_loja e descricao_loja, no topo da página, valem com a loja aberta
            meta.update({k[:-5]: v for k, v in meta.items() if k.endswith("_loja")})
        blocos = []
        if meta["caminho"] == "/":
            blocos.append({"@type": "WebSite", "@id": SITE["url"] + "/#site", "url": SITE["url"] + "/", "name": SITE["nome"], "alternateName": ["lillaem3d", "Lilla em 3D Sinop"], "inLanguage": "pt-BR",
                           "publisher": {"@id": SITE["url"] + "/#negocio"}})
        elif meta.get("migalha"):
            blocos.append(ld_migalhas([("Início", "/"), (meta["migalha"], meta["caminho"])]))
        if meta["caminho"] == "/vaso/":
            de, ate = faixa_vaso()
            blocos.append({"@type": "Product", "@id": SITE["url"] + "/vaso/#peca", "name": "Vaso do seu jeito", "description": meta["descricao"], "url": SITE["url"] + "/vaso/",
                           "image": [SITE["url"] + fotos.pegar("vaso-conjunto")["jpg"][-1][1]], "brand": {"@type": "Brand", "name": SITE["nome"]}, "category": GRUPOS["presente"]["titulo"],
                           "offers": {"@type": "AggregateOffer", "lowPrice": f"{de}.00", "highPrice": f"{ate}.00", "offerCount": len(CORES["pla"]), "priceCurrency": "BRL",
                                      "availability": "https://schema.org/InStock", "url": SITE["url"] + "/vaso/"}})
        if meta.get("faq") == "sim":
            blocos.append(ld_faq([{**d, "resposta": d["resposta_loja"]} if ABERTA and d.get("resposta_loja") else d for d in DUVIDAS if ABERTA or not d.get("loja")]))
        if arquivo.stem == "pecas":
            blocos.append({"@type": "ItemList", "name": "Peças da Lilla em 3D", "itemListElement": [
                {"@type": "ListItem", "position": i + 1, "url": SITE["url"] + endereco(p), "name": p["nome"]} for i, p in enumerate(PECAS)]})
        publicar(meta, corpo, arquivo.stem, blocos)

    # Uma página por peça
    modelo = ler(FONTE / "partes" / "peca.html")
    for n, p in enumerate(PECAS):
        if p.get("pagina"):
            continue
        g = GRUPOS[p["grupo"]]
        caminho = f'/pecas/{p["slug"]}/'
        galeria = "\n".join(
            f'<li class="fotos__item">{fotos.tag(f["arquivo"], f["alt"], "(min-width: 1000px) 560px, 88vw", "", i == 0)}</li>' for i, f in enumerate(p["fotos"]))
        mesmos = [x for x in PECAS if x["grupo"] == p["grupo"] and x is not p]
        outros = [x for x in PECAS[:9] if x["grupo"] != p["grupo"]]
        parecidas = sorted(mesmos + outros, key=lambda x: bool(x.get("exemplo")))[:4]
        meta = {
            "titulo": f'{p["nome"]} em impressão 3D | Lilla em 3D, Sinop' if len(p["nome"]) < 24 else f'{p["nome"]} em Sinop | Lilla em 3D',
            "descricao": p["seo"], "caminho": caminho, "capa": p["slug"], "classe": "pagina-peca", "tipo_og": "product",
            "preco_og": f'<meta property="product:price:amount" content="{p["preco"]:.2f}">\n<meta property="product:price:currency" content="BRL">' if p.get("preco") else "",
            "mensagem": msg_peca(p), "nome_peca": p["nome"], "grupo_nome": g["titulo"], "grupo_id": p["grupo"],
            "texto_peca": p["texto"], "detalhe_peca": p["detalhe"], "preco_peca": preco_html(p, True),
            "botao_peca": "Quero algo parecido" if p.get("exemplo") else p.get("pedir") or "Perguntar o preço",
            "botao_barra": p.get("barra") or "Pedir o meu" if p.get("tabela") or p.get("sob_medida") else "Quero algo parecido" if p.get("exemplo") else p.get("pedir") or "Perguntar o preço",
            "fatos_peca": fatos_peca(p),
            "nota_preco": ("Esta é um exemplo. Conte o que você quer e criamos a sua." if p.get("exemplo")
                           else "Preço do kit, com as peças como na foto." if p.get("preco_texto")
                           else "Preço da peça como na foto." if p.get("preco")
                           else 'Em duas cores, no Pix e já com a argola. <a href="/brindes/#precos">Ver o preço de 25, 50 e 100</a>' if p.get("tabela")
                           else "Mande a foto e as medidas. Respondemos em minutos." if p.get("sob_medida")
                           else "Diga a cor, o tamanho e a quantidade. Respondemos em minutos."),
            "outra_versao": "" if p.get("exemplo") or p.get("sob_medida") else f'<p class="ficha-peca__outra"><a class="link-forte" href="{wa(msg_outra(p))}">Quero em outra cor ou tamanho</a></p>',
            "nota_foto": p.get("nota_foto") or ("Imagem ilustrativa." if p.get("ilustrativa") else "Fotos reais da peça, com o fundo trocado. A das quatro juntas é uma montagem, na mesma escala."
                          if any(f["arquivo"] == "religiosos-grupo" for f in p["fotos"]) else "Foto real da peça. Só o fundo foi trocado."),
            "barra_texto": preco_html(p) if p.get("preco") or p.get("tabela") else f'<span class="preco--orcar">{p["curto"]}</span>',
            "galeria": galeria, "qtd_fotos": str(len(p["fotos"])),
            "parecidas": "\n".join(montador.cartao(x) for x in parecidas),
            "chamada": "nao",
        }
        if p["slug"] in VENDE:
            v = VENDE[p["slug"]]
            meta["preco_og"] += catalogo.etiquetas(p, v, SITE)
            inicial = next((o for o in v["opcoes"]["lista"] if o["id"] == v["opcoes"]["inicial"]), None) if v.get("opcoes") else None
            valor = reais(inicial["preco"] if inicial else v["preco"])
            meta.update({
                "previa": "sim" if v.get("nome") else "nao", "classe": "pagina-peca pagina-compra",
                "preco_peca": f'<span class="preco" data-preco>{valor}</span>' + (f' <span class="ficha-peca__cada" data-cada>{inicial["nome"]}, {reais(round(inicial["preco"] / inicial["pecas"], 2))} cada</span>' if inicial else ""),
                "acoes_peca": montador.compra(p) + f'<p class="ficha-peca__detalhe">{p["detalhe"]}</p>', "detalhe_peca": "", "outra_versao": "",
                "barra_texto": f'<span class="preco" data-preco-barra>{valor}</span>', "barra_botao": '<a class="botao botao--primario botao--pequeno" href="#comprar" data-barra-comprar tabindex="-1">Comprar</a>',
            })
        else:
            meta.update({
                "acoes_peca": f'<div class="ficha-peca__acoes" id="comprar"><a class="botao botao--primario botao--largo" href="{wa(meta["mensagem"])}">{ICONES["mensagem"]}{meta["botao_peca"]}</a><p class="ficha-peca__nota">{meta["nota_preco"]}</p></div>',
                "barra_botao": f'<a class="botao botao--primario botao--pequeno" href="{wa(meta["mensagem"])}" tabindex="-1">{ICONES["mensagem"]}{meta["botao_barra"]}</a>',
            })
        imagens = [SITE["url"] + fotos.pegar(f["arquivo"])["jpg"][-1][1] for f in p["fotos"]]
        publicar(meta, modelo, "peca", [ld_migalhas([("Início", "/"), ("Peças", "/pecas/"), (p["nome"], caminho)]), ld_produto(p, SITE["url"] + caminho, imagens, fotos)])

    # Arquivos de apoio
    shutil.copy(FONTE / "capas" / "inicio.jpg", SAIDA / "img" / "capa.jpg")  # endereço antigo, ainda guardado em prévias de link
    reg_arq.write_text(json.dumps({p: datas[p] for p in sorted(paginas)}, ensure_ascii=False, indent=1), encoding="utf-8")
    (SAIDA / "robots.txt").write_text(f"User-agent: *\nAllow: /\n{'Disallow: /api/' + chr(10) if ABERTA else ''}Sitemap: {SITE['url']}/sitemap.xml\n", encoding="utf-8")
    ordem = lambda p: (p != "/", p.count("/"), p)
    urls = "".join(f"<url><loc>{SITE['url']}{p}</loc><lastmod>{datas[p]["data"]}</lastmod></url>" for p in sorted(paginas, key=ordem))
    (SAIDA / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n', encoding="utf-8")
    # Endereços curtos: WhatsApp com mensagem pronta e avaliação no Google (o Cloudflare Pages lê o _redirects)
    linhas = []
    for a in SITE["atalhos"]:
        alvo = wa(a["mensagem"]) if "mensagem" in a else a["destino"]
        for c in [a["caminho"]] + a.get("apelidos", []):
            linhas += [f"{quote(c)} {alvo} 302", f"{quote(c)}/ {alvo} 302"]
    linhas += [f'/pecas/{p["antigo"]}{b} /pecas/{p["slug"]}/ 301' for p in PECAS if p.get("antigo") for b in ("", "/")]
    linhas += catalogo.ATALHOS if ABERTA else []
    (SAIDA / "_redirects").write_text("\n".join(linhas) + "\n", encoding="utf-8")
    cab = ler(FONTE / "partes" / "_headers").replace("{{scripts_soltos}}", " ".join(sorted(scripts_soltos)))
    if ABERTA:
        cab += catalogo.gravar(SAIDA, catalogo.itens(VENDE, POR_SLUG, GRUPOS, SITE, fotos, LOJA, endereco), SITE, LOJA)
    (SAIDA / "_headers").write_text(cab, encoding="utf-8")
    (SAIDA / "site.webmanifest").write_text(json.dumps({
        "name": SITE["nome"], "short_name": SITE["nome"], "lang": "pt-BR", "start_url": "/", "display": "browser",
        "background_color": "#F7F0EB", "theme_color": "#CDBADD",
        "icons": [{"src": "/icone-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/icone-512.png", "sizes": "512x512", "type": "image/png"}],
    }, ensure_ascii=False), encoding="utf-8")
    if ABERTA:  # o painel na tela do celular: ícone e nome próprios, só para /painel/
        (SAIDA / "painel.webmanifest").write_text(json.dumps({
            "name": "Lilla pedidos", "short_name": "Lilla pedidos", "lang": "pt-BR", "id": "/painel/", "start_url": "/painel/", "scope": "/painel/", "display": "standalone",
            "background_color": "#FCF9FD", "theme_color": "#CDBADD",
            "icons": [{"src": "/icone-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/icone-512.png", "sizes": "512x512", "type": "image/png"}],
        }, ensure_ascii=False), encoding="utf-8")

    # Resumo
    print(f"Site montado em site/: {len(paginas)} páginas. Loja: {LOJA['modo']}")
    print("Faixas para 1 peça (Pix):")
    for t in FAIXAS["tamanhos"]:
        linha = []
        for m, cores in (("pla", 1), ("pla", 4), ("silk", 1), ("petg", 1)):
            a, b = preco_simulado(simulador, t, m, cores, 1)
            linha.append(f"{m}{' 2-4 cores' if cores > 1 else ''} {a}-{b}")
        print(f"  {t}: " + " | ".join(linha))


if __name__ == "__main__":
    principal()
