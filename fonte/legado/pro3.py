"""Ajustes de 09/12: hero alternando escultura e vila, 'Como funciona' em 4 ou 2x2,
menu de três tracinhos no celular. Roda em cima do Main.dc.html que o pro2 gera."""
P = '/home/claude/lilla/project/Main.dc.html'
s = open(P, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:80], s.count(old))
    s = s.replace(old, new)

# ---------- CSS ----------
css = r'''
.steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px}
@media (max-width:980px){.steps{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:540px){.steps{grid-template-columns:minmax(0,1fr)}}
.mnav{display:none;position:relative}
.mnav summary{list-style:none;display:flex;align-items:center;justify-content:center;width:48px;height:48px;box-sizing:border-box;border:2px solid #4E1A33;border-radius:14px;cursor:pointer;color:#4E1A33;background:#F7F0EB}
.mnav summary::-webkit-details-marker{display:none}
.mnav summary:focus-visible{outline:2px solid #7B5C9C;outline-offset:2px}
.mnav .mx{display:none}
.mnav[open] .mx{display:block}
.mnav[open] .mo{display:none}
.mnav .mpanel{position:absolute;right:0;top:calc(100% + 8px);z-index:20;min-width:220px;display:flex;flex-direction:column;background:#F7F0EB;border:2px solid #4E1A33;border-radius:18px;padding:8px;box-shadow:0 14px 30px rgba(78,26,51,.18)}
.mnav .mpanel a{display:flex;align-items:center;min-height:48px;padding:0 14px;border-radius:12px;text-decoration:none;font-weight:700;font-size:17px;color:#4E1A33}
.mnav .mpanel a:hover{background:#EDE5F2}
.mnav .mpanel a.mcta{margin-top:6px;justify-content:center;background:#4E1A33;color:#F7F0EB}
@media (max-width:860px){.dnav{display:none !important}.mnav{display:block}}
.slides{position:relative;display:grid}
.slides>.sl{grid-area:1/1;margin:0;position:relative;animation:slfade 12s infinite}
.slides>.sl:nth-child(2){animation-delay:6s;opacity:0}
@keyframes slfade{0%{opacity:1;visibility:visible}42%{opacity:1;visibility:visible}50%{opacity:0;visibility:hidden}92%{opacity:0;visibility:hidden}100%{opacity:1;visibility:visible}}
@media (prefers-reduced-motion:reduce){.slides>.sl{animation:none}.slides>.sl:nth-child(2){display:none}}
'''
rep('textarea.fld{resize:vertical;min-height:96px}\n', 'textarea.fld{resize:vertical;min-height:96px}\n' + css.lstrip('\n'))

# ---------- Cabeçalho: menu de três tracinhos no celular ----------
rep('<header style="max-width: 1160px; margin: 0 auto; padding: 16px 24px 12px; display: flex; flex-wrap: wrap;',
    '<header style="position: relative; max-width: 1160px; margin: 0 auto; padding: 16px 24px 12px; display: flex; flex-wrap: wrap;')
rep('<nav aria-label="Seções" style="', '<nav class="dnav" aria-label="Seções" style="')
WA = 'https://wa.me/5582981199900?text=Ol%C3%A1%21%20Vim%20pelo%20site%20da%20Lilla%20em%203D%20e%20quero%20um%20or%C3%A7amento.'
mnav = f'''    <details class="mnav">
      <summary aria-label="Abrir menu">
        <svg class="mo" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>
        <svg class="mx" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg>
      </summary>
      <nav class="mpanel" aria-label="Seções">
        <a href="#o-que-fazemos">Exemplos</a>
        <a href="#ideias">Ideias</a>
        <a href="#como-funciona">Como funciona</a>
        <a href="#contato">Contato</a>
        <a class="mcta" href="{WA}">Pedir orçamento</a>
      </nav>
    </details>
'''
rep('    </nav>\n    <a class="hcta"', '    </nav>\n' + mnav + '    <a class="hcta"')

# ---------- Hero: escultura e vila se alternando ----------
start = s.index('    <figure style="grid-area: image;')
end = s.index('</figure>', start) + len('</figure>')
fig = s[start:end]
assert 'Escultura Sussurradora' in fig
cap_style = 'position: absolute; z-index: 2; left: 16px; bottom: 16px; max-width: calc(100% - 32px); box-sizing: border-box; background: #F7F0EB; border: 2px solid #4E1A33; border-radius: 16px; padding: 10px 16px; display: flex; flex-direction: column; gap: 2px'
img_style = 'position: relative; z-index: 1; display: block; width: 100%; height: auto; aspect-ratio: 4 / 5; object-fit: cover; border-radius: 32px; border: 2px solid #4E1A33; box-sizing: border-box'
def slide(src, alt, title, extra=''):
    return f'''      <figure class="sl" style="margin: 0">
        <img src="{src}" alt="{alt}" width="900" height="1125"{extra} style="{img_style}">
        <figcaption style="{cap_style}">
          <span style="font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 18px; line-height: 1.2; color: #4E1A33">{title}</span>
          <span style="font-size: 13px; color: #6B4A5A">Foto real de uma peça nossa</span>
        </figcaption>
      </figure>'''
new_fig = slide('/_blob/5d80a70fd4cb2fc72bbfb53b4e069a18', 'Montanha branca impressa em 3D, com igreja, castelo, casinhas, pinheiros e um trem sobre um viaduto', 'Vila na montanha com trem').replace('<figure class="sl" style="margin: 0">', '<figure style="grid-area: image; align-self: center; margin: 0; position: relative">', 1).replace('      <figure', '    <figure', 1)

# Destaque da galeria: a escultura entra no lugar da vila (que agora está no topo)
WA_ESC = 'https://wa.me/5582981199900?text=Ol%C3%A1%21%20Vi%20no%20site%20da%20Lilla%20em%203D%20a%20pe%C3%A7a%20%22Escultura%20Sussurradora%20de%20P%C3%A1ssaros%22%20e%20quero%20um%20or%C3%A7amento.'
s = s[:start] + new_fig + s[end:]

a0 = s.index('<article style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));')
a1 = s.index('</article>', a0)
art = s[a0:a1]
art = art.replace('<img src="/_blob/5d80a70fd4cb2fc72bbfb53b4e069a18" alt="Montanha branca impressa em 3D, com igreja, castelo, casinhas, pinheiros e um trem sobre um viaduto"', '<img src="/_blob/1aec1fffe4c003c49287f6027dd415bb" alt="Escultura de mulher com um pássaro pousado no joelho, impressa em 3D na cor preta"')
art = art.replace('>Vila na montanha com trem</h3>', '>Escultura Sussurradora de Pássaros</h3>')
art = art.replace('Uma montanha inteira, com igreja, castelo, casinhas, pinheiros e um trem cruzando o viaduto. Dá para contar as janelas e os dormentes do trilho.', 'Uma mulher sentada, com um pássaro pousado no joelho. As dobras do vestido, o cabelo preso e as penas saem direto da impressora.')
import re as _re
art = _re.sub(r'https://wa\.me/5582981199900\?text=[^"]*Vila%20na%20montanha[^"]*', WA_ESC, art)
art = _re.sub(r'\s*<img class="feat2"[^>]*>', '', art)
assert 'Escultura Sussurradora' in art and 'feat2' not in art and 'Vila' not in art, art[:300]
s = s[:a0] + art + s[a1:]

# ---------- Como funciona: 4 lado a lado ou 2x2 ----------
rep('<ol style="list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr)); gap: 24px">',
    '<ol class="steps" style="list-style: none; margin: 0; padding: 0">')

open(P, 'w', encoding='utf-8').write(s)
print('pro3 ok')
