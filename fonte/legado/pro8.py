"""09/12: celular mais curto e brindes mais para cima. Roda depois do pro7.
- Brindes sobe para logo depois de 'Quebrou uma peça?' (vale para celular e computador).
- No celular, cada grupo de ideias vira uma linha que desliza para o lado.
- No celular, 'Como funciona' fica compacto: número ao lado do texto."""
P = '/home/claude/lilla/project/Main.dc.html'
s = open(P, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:90], s.count(old))
    s = s.replace(old, new)

# 1. Move a seção de brindes
i = s.index('<section id="brindes"'); e = s.index('</section>', i) + len('</section>')
bloco = s[i:e]
s = s[:i] + s[e:]
bloco = bloco.replace('<section id="brindes" style="max-width: 1160px; margin: 0 auto; padding: 80px 24px">',
                      '<section id="brindes" style="max-width: 1160px; margin: 0 auto; padding: 0 24px 80px">', 1)
assert 'padding: 0 24px 80px' in bloco
r = s.index('<section id="reposicao"'); re_ = s.index('</section>', r) + len('</section>')
s = s[:re_] + '\n  ' + bloco + s[re_:]

# 2 e 3. CSS do celular
css = ('@media (max-width:640px){'
       '#ideias .idl{flex-wrap:nowrap !important;overflow-x:auto;margin:0 -24px !important;padding:2px 24px 8px !important;'
       'scroll-padding-left:24px;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent)}'
       '#ideias .idl::-webkit-scrollbar{display:none}#ideias .idl li{flex:none}#ideias .idl a{white-space:nowrap}'
       '#ideias h3{font-size:21px !important}'
       '.steps{gap:18px !important}'
       '.steps li{display:grid !important;grid-template-columns:40px minmax(0,1fr);column-gap:14px;row-gap:4px !important;padding:16px 0 0 !important}'
       '.steps li>span{grid-row:1 / span 2;font-size:36px !important}'
       '.steps li>h3,.steps li>p{grid-column:2}'
       '.steps li>p{font-size:15px !important}'
       '#brindes .occ{flex-wrap:nowrap !important;overflow-x:auto;max-width:100%;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);padding-bottom:4px}'
       '#brindes .occ::-webkit-scrollbar{display:none}#brindes .occ li{flex:none;white-space:nowrap}'
       '#brindes a{font-size:16px !important;padding:12px 22px !important}}')
anchor = '.idl a:focus-visible{outline:2px solid #F7F0EB;outline-offset:2px}'
rep(anchor, anchor + css)
# grupos de ideias mais juntos no celular
rep('<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr)); gap: 40px 56px">',
    '<div class="idgrupos" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr)); gap: 40px 56px">')
rep(css, css[:-1] + '.idgrupos{row-gap:26px !important}#ideias .idgrupos>div{gap:10px !important}}')
# 4. Cores numa linha só no celular, e medidas mais juntas
rep('<ul style="list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(clamp(96px, (640px - 100%) * 999, (100% - 24px) / 3), 1fr)); gap: 24px 12px">',
    '<ul class="cores6" style="list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(clamp(96px, (640px - 100%) * 999, (100% - 24px) / 3), 1fr)); gap: 24px 12px">')
rep('<dl style="margin: 0; padding-top: 32px; border-top: 2px solid #D9CBE2; display: flex; flex-wrap: wrap; gap: 20px 40px">',
    '<dl class="medidas" style="margin: 0; padding-top: 32px; border-top: 2px solid #D9CBE2; display: flex; flex-wrap: wrap; gap: 20px 40px">')
css2 = ('@media (min-width:381px) and (max-width:640px){'
        '.cores6{grid-template-columns:repeat(6,minmax(0,1fr)) !important;gap:8px 4px !important}'
        '.cores6>li{gap:6px !important}'
        '.cores6>li>span:first-child{width:46px !important;height:46px !important}'
        '.cores6>li>span:first-child>span{width:14px !important;height:14px !important}'
        '.cores6>li>span:last-child{font-size:12px !important}}'
        '@media (max-width:640px){.medidas{padding-top:22px !important;gap:14px !important}.medidas dt{font-size:22px !important}.medidas dd{font-size:15px !important}}')
rep('#ideias .idgrupos>div{gap:10px !important}}', '#ideias .idgrupos>div{gap:10px !important}}' + css2)

open(P, 'w', encoding='utf-8').write(s)
print('pro8 ok')
