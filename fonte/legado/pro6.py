"""09/12: fotos tratadas no Gemini, caveira vista de lado (vaso) e cartão novo da batata frita.
Roda depois do pro5."""
from urllib.parse import quote
P = '/home/claude/lilla/project/Main.dc.html'
s = open(P, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:90], s.count(old))
    s = s.replace(old, new)

# 1. Legenda do topo: a foto teve o fundo tratado, então não chamamos de "foto real"
rep('>Foto real de uma peça nossa<', '>Peça feita por nós<')

# 2. Caveira agora aparece de lado, mostrando que é um vaso
rep('alt="Caveira decorativa branca de faces retas, impressa em 3D"',
    'alt="Caveira porta-joias branca de faces retas, vista de lado, impressa em 3D"')
rep('line-height: 1.15">Caveira decorativa</h3>', 'line-height: 1.15">Caveira porta-joias</h3>')
rep('%22Caveira%20decorativa%22', '%22' + quote('Caveira porta-joias') + '%22', 2)

# 3. Cartão novo: batata frita (cor forte logo no começo da galeria)
nome = 'Batata frita articulada'
q = quote(nome)
arrow = ('<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
         'stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path></svg>')
card = f'''
        <article class="card" style="display: flex; flex-direction: column; background: #F7F0EB; border: 2px solid #4E1A33; border-radius: 24px; overflow: hidden">
          <img src="/_blob/batata00000000000000000000000000" alt="Caixinha vermelha com batatas fritas amarelas articuladas, impressa em 3D" loading="lazy" decoding="async" width="900" height="1125" style="display: block; width: 100%; height: auto; aspect-ratio: 4 / 5; object-fit: cover; border-bottom: 2px solid #4E1A33">
          <div style="padding: 20px 22px 16px; display: flex; flex-direction: column; gap: 6px; flex: 1 1 auto">
            <span style="font-size: 12px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #6B4A5A">Presente</span>
            <h3 style="margin: 0; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 24px; line-height: 1.15">{nome}</h3>
            <div class="cardlinks"><a href="https://wa.me/5582981199900?text=Ol%C3%A1%21%20Vi%20no%20site%20da%20Lilla%20em%203D%20a%20pe%C3%A7a%20%22{q}%22%20e%20quero%20um%20or%C3%A7amento." style="display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600">Quero uma assim {arrow}</a><a class="alt" href="https://wa.me/5582981199900?text=Ol%C3%A1%21%20Vi%20no%20site%20da%20Lilla%20em%203D%20a%20pe%C3%A7a%20%22{q}%22%20e%20quero%20uma%20parecida%2C%20com%20algumas%20mudan%C3%A7as.">Quero parecida, do meu jeito</a></div>
          </div>
        </article>'''
i = s.index('alt="Organizador de pia preto')
j = s.index('</article>', i) + len('</article>')
assert s.count('batata00000000000000000000000000') == 0
s = s[:j] + card + s[j:]

# 4. Com 6 peças, o cartão "A sua ideia" ficaria sozinho na última linha: no computador ele vira uma faixa larga
rep('<article class="card" style="display: flex; flex-direction: column; justify-content: space-between; gap: 28px; background: #4E1A33',
    '<article class="card ideia" style="display: flex; flex-direction: column; justify-content: space-between; gap: 28px; background: #4E1A33')
css = ('@media (min-width:861px){'
       '.gal>.ideia{grid-column:1/-1;flex-direction:row !important;align-items:center;gap:40px !important;padding:36px 44px !important}'
       '.gal>.ideia>div:first-child{flex:1.3 1 0}'
       '.gal>.ideia>div:nth-child(2){flex:1 1 0;padding-top:0 !important;border-top:0 !important;padding-left:36px;border-left:1px solid #7A4A63}'
       '.gal>.ideia>a{align-self:center !important;flex:none}}')
anchor = '.gal{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}'
rep(anchor, anchor + css)

open(P, 'w', encoding='utf-8').write(s)
print('ok')
