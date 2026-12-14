import re
from urllib.parse import quote
src='/home/claude/Main.before-pro2.dc.html'; dst='/home/claude/lilla/project/Main.dc.html'
s=open(src,encoding='utf-8').read()
F="font-family: 'Fraunces', Georgia, serif"
W='#4E1A33'; M='#6B4A5A'; C='#F7F0EB'
WA='https://wa.me/5582981199900?text='+quote('Olá! Vim pelo site da Lilla em 3D e quero um orçamento.')
H2=f"margin: 0; {F}; font-weight: 600; font-size: clamp(1.9rem, 3.4vw, 2.75rem); line-height: 1.08; letter-spacing: -0.015em; text-wrap: balance"
wasvg='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.2-5A8.5 8.5 0 1 1 21 11.5z"></path></svg>'
def rep(o,n,c=1):
    global s
    assert s.count(o)==c,(o[:70],s.count(o)); s=s.replace(o,n)
# 1) fontes próprias (sem depender do Google)
s,n=re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>\n','',s); assert n==1
rep("<style>\nbody{margin:0;background:#F7F0EB}","<style>\n@font-face{font-family:'Fraunces';font-style:normal;font-weight:500 700;font-display:swap;src:url(/_blob/b97b083ebe3da249baccf74ede1ff152) format('woff2')}\n@font-face{font-family:'DM Sans';font-style:normal;font-weight:400 700;font-display:swap;src:url(/_blob/b081de3fead07494001a31c86dadbb1a) format('woff')}\nbody{margin:0;background:#F7F0EB}")
assert "'Jost', 'Segoe UI', system-ui, sans-serif" in s
s=s.replace("'Jost', 'Segoe UI', system-ui, sans-serif","'DM Sans', 'Segoe UI', system-ui, sans-serif")
# 2) textura de camadas nas faixas vinho
TEX="background-image: repeating-linear-gradient(0deg, rgba(247, 240, 235, 0.05) 0px, rgba(247, 240, 235, 0.05) 1px, transparent 1px, transparent 8px)"
rep(f'<section id="ideias" style="background: {W}; color: {C}">',f'<section id="ideias" style="background-color: {W}; {TEX}; color: {C}">')
rep(f'<footer style="background: {W}; color: #EADDE6">',f'<footer style="background-color: {W}; {TEX}; color: #EADDE6">')
# 3) contato com montagem do pedido
a=s.index('<!-- Contato -->'); b=s.index('<!-- Rodapé -->')
old=s[a:b]
d0=old.index('<dl style="margin: 0; display: flex; flex-direction: column; gap: 0">'); d1=old.index('</dl>')+5
dl=old[d0:d1].replace('<dl style="margin: 0; display: flex; flex-direction: column; gap: 0">','<dl style="margin: 8px 0 0; align-self: stretch; display: flex; flex-direction: column; gap: 0; border-top: 2px solid #EDE5F2">')
LB=f"font-weight: 600; font-size: 15px; color: {W}"
def chip(v,chk=''): return f'<label class="chip"><input type="radio" name="tamanho" value="{v}"{chk}><span>{v}</span></label>'
cores=''.join(f'<option>{c}</option>' for c in ['Ainda não sei','Preto','Branco','Amarelo','Vermelho','Bege','Cinza','Outra cor (pintada à mão)'])
contact=f'''<!-- Contato -->
  <section id="contato" style="background: #FFFFFF; border-top: 2px solid {W}">
    <div style="max-width: 1160px; margin: 0 auto; padding: 80px 24px; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(380px, 100%), 1fr)); gap: 40px 64px; align-items: start">
      <div style="display: flex; flex-direction: column; gap: 20px; align-items: flex-start">
        <h2 style="{H2}">Conte o que você precisa</h2>
        <p style="margin: 0; color: {M}; font-size: 18px; max-width: 28em">Preencha o que souber e toque em enviar. A conversa no WhatsApp já abre com a mensagem pronta, e lá você pode mandar foto, desenho ou medidas.</p>
        <p style="margin: 0; color: {M}; font-size: 18px; max-width: 28em">Quem responde é a Lídice, que acompanha o seu pedido do orçamento à entrega.</p>
        {dl}
      </div>
      <form id="pedido" style="margin: 0; display: flex; flex-direction: column; gap: 22px; background: {C}; border: 2px solid {W}; border-radius: 24px; padding: clamp(20px, 4vw, 32px)">
        <div style="display: flex; flex-direction: column; gap: 8px">
          <label for="pedido-ideia" style="{LB}">O que você precisa?</label>
          <textarea class="fld" id="pedido-ideia" name="ideia" rows="3" placeholder="Ex.: um suporte para dois controles, um organizador para a gaveta da cozinha"></textarea>
        </div>
        <fieldset style="margin: 0; padding: 0; border: 0; display: flex; flex-direction: column; gap: 8px">
          <legend style="padding: 0 0 8px; {LB}">Tamanho aproximado</legend>
          <div style="display: flex; flex-wrap: wrap; gap: 8px">{chip('Cabe na mão')}{chip('Até 15 cm')}{chip('Até 25 cm')}{chip('Não sei',' checked')}</div>
        </fieldset>
        <div style="display: flex; flex-wrap: wrap; gap: 16px">
          <div style="flex: 2 1 200px; min-width: 0; display: flex; flex-direction: column; gap: 8px">
            <label for="pedido-cor" style="{LB}">Cor</label>
            <select class="fld" id="pedido-cor" name="cor">{cores}</select>
          </div>
          <div style="flex: 1 1 100px; min-width: 0; display: flex; flex-direction: column; gap: 8px">
            <label for="pedido-qtd" style="{LB}">Quantidade</label>
            <input class="fld" id="pedido-qtd" name="qtd" type="number" min="1" value="1" inputmode="numeric">
          </div>
        </div>
        <div style="display: flex; flex-direction: column; gap: 8px">
          <label for="pedido-nome" style="{LB}">Seu nome</label>
          <input class="fld" id="pedido-nome" name="nome" type="text" autocomplete="given-name">
        </div>
        <a id="pedido-enviar" href="{WA}" style="display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 56px; box-sizing: border-box; padding: 14px 22px; background: {W}; color: {C}; font-weight: 600; font-size: 18px; text-decoration: none; border-radius: 999px">
          {wasvg}
          Enviar pelo WhatsApp
        </a>
      </form>
    </div>
  </section>

  '''
s=s[:a]+contact+s[b:]
# 4) css dos campos
css=".chip{position:relative;display:inline-flex}\n.chip input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer}\n.chip span{display:inline-flex;align-items:center;min-height:44px;box-sizing:border-box;padding:8px 16px;border:2px solid #4E1A33;border-radius:999px;background:#fff;font-weight:600;font-size:15px}\n.chip input:checked+span{background:#4E1A33;color:#F7F0EB}\n.chip input:focus-visible+span{outline:2px solid #7B5C9C;outline-offset:2px}\n.fld{width:100%;box-sizing:border-box;border:2px solid #4E1A33;border-radius:14px;background:#fff;padding:12px 14px;font:inherit;font-size:16px;color:#4E1A33}\n.fld:focus-visible{outline:2px solid #7B5C9C;outline-offset:2px}\n.fld::placeholder{color:#7E6472}\ntextarea.fld{resize:vertical;min-height:96px}\n"
rep('</style>\n</helmet>',css+'</style>\n</helmet>')
rep('Coisa de usar todo dia, peça que quebrou, presente ou decoração. Você diz o que precisa e a gente imprime em 3D, sob medida, em Sinop.','Utilidades para o dia a dia, peças de reposição, presentes e decoração. Você diz o que precisa e a gente imprime em 3D, sob medida, em Sinop.')
# grupo de ideias: sem conserto nem reposição
m=re.search(r'(<h3[^>]*>)Para consertar e adaptar(</h3>\s*<ul[^>]*>)(.*?)(</ul>)',s,re.S); assert m
li=re.match(r'<li[^>]*>',m.group(3)).group(0)
novos=['Peça de reposição','Tampa que quebrou','Puxador','Encaixe sob medida','Adaptador','Calço','Suporte de ferramenta','Coletor de pó']
s=s[:m.start()]+m.group(1)+'Para repor e adaptar'+m.group(2)+''.join(li+x+'</li>' for x in novos)+m.group(4)+s[m.end():]
# destaque: vila na montanha
WAV='https://wa.me/5582981199900?text='+quote('Olá! Vi no site da Lilla em 3D a peça "Vila na montanha com trem" e quero um orçamento.')
arrow='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path></svg>'
feat=f"""      <article style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); background: {C}; border: 2px solid {W}; border-radius: 28px; overflow: hidden">
        <img src="/_blob/5d80a70fd4cb2fc72bbfb53b4e069a18" alt="Montanha branca impressa em 3D, com igreja, castelo, casinhas, pinheiros e um trem sobre um viaduto" loading="lazy" decoding="async" width="900" height="1125" style="display: block; width: 100%; height: 100%; aspect-ratio: 4 / 5; object-fit: cover">
        <div style="padding: clamp(24px, 4vw, 40px); display: flex; flex-direction: column; justify-content: center; gap: 14px">
          <span style="font-size: 12px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: {M}">Decoração</span>
          <h3 style="margin: 0; {F}; font-weight: 600; font-size: clamp(1.8rem, 3vw, 2.4rem); line-height: 1.05; letter-spacing: -0.015em; text-wrap: balance">Vila na montanha com trem</h3>
          <p style="margin: 0; color: {M}; font-size: 17px">Uma montanha inteira, com igreja, castelo, casinhas, pinheiros e um trem cruzando o viaduto. Dá para contar as janelas e os dormentes do trilho.</p>
          <a href="{WAV}" style="align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600">Quero uma assim {arrow}</a>
        </div>
        <img class="feat2" src="/_blob/efb81c5465d3bdf70439681070624cf7" alt="A mesma peça vista de lado, com o trem saindo do túnel" loading="lazy" decoding="async" width="900" height="1125" style="width: 100%; height: 100%; aspect-ratio: 4 / 5; object-fit: cover">
      </article>
"""
anchor='      <p class="swipe"'
assert s.count(anchor)==1
s=s.replace(anchor,feat+anchor)
rep('.swipe{display:none}\n','.swipe{display:none}\n.feat2{display:block}\n')
rep('.swipe{display:block}','.swipe{display:block}.feat2{display:none}')
m=re.search(r'          <details class="faq"[^>]*>\n            <summary[^>]*>Como eu recebo\?.*?</details>\n',s,re.S); assert m
blk=m.group(0).replace('Como eu recebo?','Como eu pago?').replace('A gente entrega em Sinop ou você retira com a gente, como preferir.','Pix, cartão ou o meio que for melhor para você. A gente combina na conversa.')
assert 'Pix' in blk
s=s[:m.end()]+blk+s[m.end():]
s=re.sub(r'"height":\d+','"height":HPLACE',s,count=1)
open(dst,'w',encoding='utf-8').write(s)
print(s.count('<div'),s.count('</div>'),s.count('<section'),s.count('</section>'),'Jost' in s)
