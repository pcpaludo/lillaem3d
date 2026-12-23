"""Junta pagina.html + pagina.js + fontes + fotos num HTML só: python3 montar.py -> 'Lilla em 3D.html'"""
import base64, re, subprocess
from pathlib import Path
from urllib.parse import quote
from PIL import Image
R = Path(__file__).resolve().parent
FONTES = Path('/home/claude/lillaem3d/fonte/fontes')
QUAD = Path('/home/claude/lillaem3d/fonte/instagram/pronto/quadradas')
b64 = lambda p, t: f'data:{t};base64,' + base64.b64encode(Path(p).read_bytes()).decode()

PECAS = [  # foto, nome, preço, alt, artigo
    ('presepio', 'Presépio minimalista', 40, 'Presépio branco com Maria, José e o Menino Jesus', 'o'),
    ('aparecida', 'Aparecida porta-terço', 40, 'Imagem branca de Nossa Senhora Aparecida com base para o terço', 'a'),
    ('dragao', 'Dragão articulado', 35, 'Dragão vermelho articulado', 'o'),
    ('organizador-controles-tv', 'Organizador de 4 divisórias', 30, 'Organizador cinza com o controle do ar-condicionado', 'o'),
    ('escultura', 'Mulher com pássaro', 60, 'Escultura preta de mulher sentada com um pássaro no joelho', 'a escultura'),
    ('jesus-sentado', 'Jesus sentado', 40, 'Imagem branca de Jesus sentado', 'o'),
    ('suporte-controle', 'Suporte para 2 controles', 35, 'Suporte preto e bege para dois controles de videogame', 'o'),
    ('caveira', 'Caveira porta-joias', 35, 'Caveira branca de faces retas', 'a'),
    ('batata', 'Batata frita articulada', 25, 'Caixinha vermelha com batatas amarelas que se mexem', 'a'),
    ('cruz-espinhos', 'Cruz com coroa de espinhos', 25, 'Cruz de mesa branca com manto e coroa de espinhos', 'a'),
    ('porta-cotonete', 'Porta-cotonete e algodão', 25, 'Dois potes brancos canelados com cotonetes e algodão', 'o'),
    ('dente', 'Porta-escova dentinho', 45, 'Porta-escova branco em formato de dente sorrindo', 'o'),
]
def foto(n):
    p = R / 'img' / f'{n}.webp'; p.parent.mkdir(exist_ok=True)
    if not p.exists(): subprocess.run(['convert', QUAD / f'{n}.jpg', '-resize', '760x760', '-quality', '80', '-define', 'webp:method=6', p], check=True)
    return p
def fundo(p):  # cor da borda de baixo da foto, para a legenda continuar a cena
    im = Image.open(p).convert('RGB'); w, h = im.size
    c = im.crop((0, h - 6, w, h)).resize((1, 1), Image.BOX).getpixel((0, 0))
    L = lambda q: sum(k * ((v / 255 / 12.92) if v <= 10 else ((v / 255 + .055) / 1.055) ** 2.4) for k, v in zip((.2126, .7152, .0722), q))
    branco, escuro = 1.05 / (L(c) + .05), (L(c) + .05) / (L((42, 10, 26)) + .05)
    print(p.stem, round(branco, 1), round(escuro, 1))
    return '#%02x%02x%02x' % c, '#fff' if branco > 4.6 or branco > escuro else '#2A0A1A'
def peca(t):
    f, nome, preco, alt, art = t; p = foto(f); cor, tinta = fundo(p)
    art = art if ' ' in art else art + ' ' + nome[0].lower() + nome[1:] if f not in ('aparecida', 'jesus-sentado') else art + (' imagem de Nossa Senhora Aparecida' if f == 'aparecida' else ' Jesus sentado')
    msg = quote(f'Olá! Vim pelo site e quero {art}, de R$ {preco}.')
    return f'<a class="peca" style="--f:{cor};--t:{tinta}" target="_blank" rel="noopener" href="https://wa.me/5566992096109?text={msg}"><img src="{b64(p, "image/webp")}" width="760" height="760" alt="{alt}"><span><b>{nome}</b><em>R$ {preco}</em><small>Pedir no WhatsApp</small></span></a>'

h = (R / 'pagina.html').read_text()
h = h.replace('{{vitrine}}', '\n'.join(map(peca, PECAS))).replace('{{js}}', (R / 'pagina.js').read_text())
h = re.sub(r'\{\{fonte:([\w-]+)\}\}', lambda m: b64(FONTES / f'{m[1]}.woff2', 'font/woff2'), h)
h = re.sub(r'\{\{foto:([\w-]+)\}\}', lambda m: b64(foto(m[1]), 'image/webp'), h)
assert '{{' not in h, re.findall(r'\{\{.{0,30}', h)
fora = [u for u in re.findall(r'(?:src|href)=["\'](https?://[^"\']+)', h) if not re.match(r'https://(wa\.me|www\.instagram\.com|lillaem3d\.com\.br)', u)]
assert not fora, fora
(R / 'index.html').write_text(h); print(round(len(h) / 1024), 'KB')
