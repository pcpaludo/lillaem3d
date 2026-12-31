"""Catálogo da loja: os arquivos do Google Merchant Center e da Meta, os dados estruturados e as etiquetas da peça que compra no site.

Quem chama é o fonte/build.py, e só com a loja aberta. O passo a passo para o dono está em fonte/CATALOGO.md.
O preço sai de fonte/dados/loja.json, o mesmo que o servidor cobra. A prova é fonte/ferramentas/loja/prova_catalogo.py.
"""
import csv
import io
import re
from html import escape, unescape

# O que o catálogo pede e o pecas.json não tem. Tudo aqui descreve a peça da foto.
#   titulo: o nome da peça com o que as pessoas procuram, sem propaganda.   cores: as que estão no campo "material" da peça.
#   categoria: número da lista oficial do Google (google.com/basepages/producttype/taxonomy-with-ids.en-US.txt).
#   fotos: a foto principal de cada opção ("" na peça sem opção), quando não é a primeira da peça.   nota: o que a foto mostra e não vai junto.
FICHAS = {
    "mini-jesus-com-ovelhinha": {
        "titulo": "Mini Jesus com ovelhinha, 6 cm", "cores": ["branco", "marrom", "pele"],
        "categoria": 5609,  # Home & Garden > Decor > Figurines
        "fotos": {"1": "mini-jesus-perto"}},
    "cruz-florida-com-nome": {
        "titulo": "Cruz de mesa florida com nome gravado, 14 cm", "cores": ["marrom", "branco", "amarelo"],
        "categoria": 97},  # Religious & Ceremonial > Religious Items
    "suporte-de-controle-onda": {
        "titulo": "Suporte de mesa Onda para controle de PS5, com nome", "cores": ["azul", "branco"],
        "nota": "O controle da foto não acompanha.", "categoria": 1505},  # Electronics > Video Game Console Accessories > Home Game Console Accessories
    "porta-controle-de-parede": {
        "titulo": "Porta-controle remoto de parede, 3 lugares", "cores": ["branco", "roxo"],
        "fotos": {"": "porta-controle-frente"}, "categoria": 636},  # Home & Garden > Household Supplies > Storage & Organization
    "estojo-com-nome": {
        "titulo": "Estojo rígido com nome na tampa, 21 cm", "cores": ["lilás", "branco", "roxo"],
        "categoria": 3062},  # Office Supplies > Filing & Organization > Pen & Pencil Cases
}
AVISO = "LOJA EM TESTE. Não cadastre este arquivo no Google nem na Meta: as peças ainda não estão à venda. Ele fica pronto quando a loja for ligada."
MOEDA = "BRL"
# Endereços próprios para anúncio e bio. Levam à parte certa da página que já existe, para não haver duas páginas iguais brigando na busca.
ATALHOS = [f"/{a}{b} {alvo} 301" for a, alvo in (("presentes-com-nome", "/presentes/#com-nome"), ("lembrancinhas-religiosas", "/religiosos/#lembrancinhas")) for b in ("", "/")]


def limpo(texto):
    """Texto de catálogo: sem HTML e sem a frase que fala de preço, porque preço tem campo próprio."""
    frases = re.split(r"(?<=[.!?])\s+", unescape(re.sub(r"<[^>]+>", "", texto)).strip())
    return " ".join(f for f in frases if "R$" not in f)


def opcoes(v):
    """As opções da peça, ou uma só quando ela não tem opção."""
    return v["opcoes"]["lista"] if v.get("opcoes") else [{"id": "", "nome": "", "preco": v["preco"], "pecas": 1}]


def codigo(slug, o):
    return f'{slug}-{o["id"]}' if o["id"] else slug


def link(base, o):
    """Cada kit tem o próprio endereço, que já abre com ele marcado (fonte/js/loja-compartilhar.js)."""
    return f'{base}?opcao={o["id"]}' if o["id"] else base


def itens(vende, pecas, grupos, site, fotos, loja, endereco):
    """Uma linha por peça e por opção. É a fonte dos dois arquivos."""
    saida = []
    jpg = lambda nome: site["url"] + fotos.pegar(nome)["jpg"][-1][1]
    for slug, v in vende.items():
        p, f = pecas[slug], FICHAS.get(slug, {})
        nomes = [x["arquivo"] for x in p["fotos"]]
        prazo = loja["prazo_pronta"] if v.get("pronta") else loja["prazo_encomenda"]
        for o in opcoes(v):
            principal = f.get("fotos", {}).get(o["id"], nomes[0])
            titulo = f.get("titulo", p["nome"])
            saida.append({
                "id": codigo(slug, o),
                "titulo": f'{titulo}, {o["nome"][0].lower()}{o["nome"][1:]}' if o["id"] else titulo,
                "descricao": " ".join(t for t in (
                    f'{o["nome"]}.' if o["id"] else "", limpo(p["texto"]), limpo(p["detalhe"]), f.get("nota", ""),
                    f'Tamanho: {p["medida"]}.' if p.get("medida") else "", f'Impressão 3D em {p["material"]}.') if t),
                "link": link(site["url"] + endereco(p), o),
                "foto": jpg(principal), "outras": [jpg(n) for n in nomes if n != principal][:10],
                "preco": f'{o["preco"]:.2f} {MOEDA}', "grupo": slug if o["id"] else "", "opcao": o["nome"], "pecas": o["pecas"],
                "tipo": grupos[p["grupo"]]["titulo"], "categoria": f.get("categoria"), "cor": "/".join(f.get("cores", [])),
                "material": p["material"].split()[0], "prazo": prazo, "marca": site["nome"]})
    return saida


def google_xml(lista, site, teste):
    """RSS 2.0 com os campos g: do Merchant Center. O frete fica de fora, porque depende do CEP: ele se configura na conta."""
    def um(i):
        campos = [("g:id", i["id"]), ("g:title", i["titulo"]), ("g:description", i["descricao"]), ("g:link", i["link"]), ("g:image_link", i["foto"])]
        campos += [("g:additional_image_link", u) for u in i["outras"]]
        campos += [("g:availability", "in_stock"), ("g:price", i["preco"]), ("g:condition", "new"), ("g:brand", i["marca"]), ("g:identifier_exists", "no"),
                   ("g:product_type", i["tipo"]), ("g:google_product_category", i["categoria"]), ("g:material", i["material"]), ("g:color", i["cor"]),
                   ("g:item_group_id", i["grupo"]), ("g:size", i["opcao"]), ("g:multipack", i["pecas"] if i["pecas"] > 1 else ""),
                   ("g:min_handling_time", 0), ("g:max_handling_time", i["prazo"])]
        return "<item>\n" + "".join(f"<{n}>{escape(str(v), quote=False)}</{n}>\n" for n, v in campos if v not in ("", None)) + "</item>\n"
    nome = ("TESTE, NÃO CADASTRAR: " if teste else "") + site["nome"]
    return ('<?xml version="1.0" encoding="UTF-8"?>\n' + (f"<!-- {AVISO} -->\n" if teste else "")
            + f'<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n<channel>\n<title>{escape(nome)}</title>\n<link>{site["url"]}/</link>\n'
            f'<description>{escape(AVISO if teste else "Peças que você compra no site da " + site["nome"])}</description>\n' + "".join(map(um, lista)) + "</channel>\n</rss>\n")


COLUNAS_META = ["id", "title", "description", "availability", "condition", "price", "link", "image_link", "brand", "additional_image_link",
                "item_group_id", "google_product_category", "product_type", "size", "color", "material"]


def meta_csv(lista, teste):
    """O CSV do Gerenciador de Comércio. Linha que começa com # é comentário no modelo da própria Meta."""
    f = io.StringIO()
    w = csv.writer(f, lineterminator="\n")
    if teste:
        f.write(f"# {AVISO}\n".replace(",", ";"))
    w.writerow(COLUNAS_META)
    for i in lista:
        w.writerow([i["id"], i["titulo"], i["descricao"], "in stock", "new", i["preco"], i["link"], i["foto"], i["marca"], ",".join(i["outras"]),
                    i["grupo"], i["categoria"] or "", i["tipo"], i["opcao"], i["cor"], i["material"]])
    return f.getvalue()


def gravar(saida, lista, site, loja):
    """Escreve /catalogo/ e devolve o trecho do _headers. Em teste, os arquivos saem com aviso e fechados para robô."""
    teste, pasta = loja["modo"] != "ligada", saida / "catalogo"
    pasta.mkdir(exist_ok=True)
    (pasta / "google.xml").write_text(google_xml(lista, site, teste), encoding="utf-8")
    (pasta / "meta.csv").write_text(meta_csv(lista, teste), encoding="utf-8")
    return "\n/catalogo/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n" if teste else ""


# ---------------------------------------------------------------- a página da peça

def _oferta(url, o, v, site, loja):
    prazo = loja["prazo_pronta"] if v.get("pronta") else loja["prazo_encomenda"]
    return {
        "@type": "Offer", "url": link(url, o), "price": f'{o["preco"]:.2f}', "priceCurrency": MOEDA,
        "availability": "https://schema.org/InStock", "itemCondition": "https://schema.org/NewCondition", "seller": {"@id": site["url"] + "/#negocio"},
        # O que está em /trocas-e-devolucoes/: 7 dias, devolução grátis e o dinheiro inteiro de volta.
        "hasMerchantReturnPolicy": {
            "@type": "MerchantReturnPolicy", "applicableCountry": "BR", "returnPolicyCountry": "BR", "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow", "merchantReturnDays": 7,
            "returnMethod": "https://schema.org/ReturnByMail", "returnFees": "https://schema.org/FreeReturn", "refundType": "https://schema.org/FullRefund", "merchantReturnLink": site["url"] + "/trocas-e-devolucoes/"},
        # Sem shippingRate nem transitTime: os dois dependem do CEP, e valor inventado aqui vira promessa na busca.
        "shippingDetails": {
            "@type": "OfferShippingDetails", "shippingDestination": {"@type": "DefinedRegion", "addressCountry": "BR"},
            "deliveryTime": {"@type": "ShippingDeliveryTime", "handlingTime": {"@type": "QuantitativeValue", "minValue": 0, "maxValue": prazo, "unitCode": "DAY"},
                             "businessDays": {"@type": "OpeningHoursSpecification", "dayOfWeek": [f"https://schema.org/{d}" for d in ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday")]}}}}


def ld_compra(bloco, p, v, site, loja, fotos):
    """Peça que compra no site. Com kit vira ProductGroup, uma variante por kit: a vitrine do Google não aceita AggregateOffer."""
    slug, url, f = p["slug"], bloco["url"], FICHAS.get(p["slug"], {})
    comum = {"material": p["material"].split()[0], **({"color": "/".join(f["cores"])} if f.get("cores") else {})}
    lista = opcoes(v)
    if not v.get("opcoes"):
        return {**bloco, "description": limpo(bloco["description"]), "sku": slug, **comum, "offers": _oferta(url, lista[0], v, site, loja)}
    foto = lambda o: [site["url"] + fotos.pegar(f["fotos"][o["id"]])["jpg"][-1][1]] if o["id"] in f.get("fotos", {}) else bloco["image"]
    return {**bloco, "@type": "ProductGroup", "description": limpo(bloco["description"]), **comum, "productGroupID": slug, "variesBy": ["https://schema.org/size"],
            "hasVariant": [{"@type": "Product", "@id": f'{url}#{codigo(slug, o)}', "sku": codigo(slug, o), "name": f'{p["nome"]}, {o["nome"][0].lower()}{o["nome"][1:]}', "size": o["nome"],
                            "description": f'{o["nome"]}. {limpo(bloco["description"])}', "image": foto(o), "offers": _oferta(url, o, v, site, loja)} for o in lista]}


def etiquetas(p, v, site):
    """As etiquetas product: que a Meta lê para ligar a página ao catálogo. O preço sai do build.py."""
    o = next((x for x in opcoes(v) if x["id"] == v.get("opcoes", {}).get("inicial", "")))
    pares = [("product:retailer_item_id", codigo(p["slug"], o)), ("product:item_group_id", p["slug"] if o["id"] else ""), ("product:availability", "in stock"),
             ("product:condition", "new"), ("product:brand", site["nome"])]
    return "".join(f'\n<meta property="{n}" content="{escape(c)}">' for n, c in pares if c)


def linhas_preco(slugs, vende, pecas, reais, endereco):
    """{% precos_loja a,b %}: as linhas da tabela de preço, uma por kit, tiradas de loja.json. Peça pausada some da tabela."""
    saida, junto = [], lambda v: reais(v).replace(" ", "&nbsp;")
    for slug in slugs.split(","):
        if slug not in vende:
            continue
        p, v = pecas[slug], vende[slug]
        for o in opcoes(v):
            nome = p["nome"] + (f', {o["nome"][0].lower()}{o["nome"][1:]}' if o["id"] else "")
            saida.append(f'<tr><th scope="row"><a href="{link(endereco(p), o)}">{nome}</a></th><td>{junto(o["preco"])}</td><td>{junto(round(o["preco"] / o["pecas"], 2))}</td></tr>')
    return "\n".join(saida)
