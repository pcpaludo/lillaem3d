"""09/12: ajustes só para telas grandes (computador). Roda depois do pro6.
- Galeria em 4 colunas a partir de 1100px, com o cartão 'A sua ideia' ocupando 2 colunas na segunda linha.
- Peça em destaque (escultura) com foto quadrada no computador, para o bloco não ocupar a tela inteira.
- Links dos cartões alinhados na base, mesmo quando o título quebra em duas linhas."""
P = '/home/claude/lilla/project/Main.dc.html'
s = open(P, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:90], s.count(old))
    s = s.replace(old, new)

rep('<article style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); background: #F7F0EB; border: 2px solid #4E1A33; border-radius: 28px; overflow: hidden">',
    '<article class="destaque" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); background: #F7F0EB; border: 2px solid #4E1A33; border-radius: 28px; overflow: hidden">')

css = (
    '@media (min-width:861px){'
    '.destaque>img{aspect-ratio:1/1 !important;height:auto !important}'
    '.gal>.card>div{min-height:0}.gal .cardlinks{margin-top:auto}}'
    '@media (min-width:1100px){'
    '.gal{grid-template-columns:repeat(4,minmax(0,1fr)) !important;gap:20px !important}'
    '.gal>.card:not(.ideia) h3{font-size:21px !important}'
    '.gal>.ideia{grid-column:span 2 !important;flex-direction:column !important;align-items:stretch !important;justify-content:space-between !important;gap:22px !important;padding:32px 36px !important}'
    '.gal>.ideia>div:first-child,.gal>.ideia>div:nth-child(2){flex:none !important}'
    '.gal>.ideia>div:nth-child(2){padding-left:0 !important;border-left:0 !important;padding-top:16px !important;border-top:1px solid #7A4A63 !important}'
    '.gal>.ideia>a{align-self:flex-start !important}}'
)
anchor = '.gal>.ideia>a{align-self:center !important;flex:none}}'
rep(anchor, anchor + css)
open(P, 'w', encoding='utf-8').write(s)
print('pro7 ok')
