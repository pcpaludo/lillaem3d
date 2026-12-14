"""09/12 (pesquisa de 177 sites): entrada por situação, bloco de reposição, brindes,
ideias clicáveis, 'quero parecida', prévia antes de imprimir, formulário mais guiado, FAQ.
Roda depois do pro3, em cima do Main.dc.html."""
import re
from urllib.parse import quote
P = '/home/claude/lilla/project/Main.dc.html'
s = open(P, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:90], s.count(old))
    s = s.replace(old, new)

def wa(msg):
    return 'https://wa.me/5582981199900?text=' + quote(msg, safe='')

ARROW = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path></svg>'
BUBBLE = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.2-5A8.5 8.5 0 1 1 21 11.5z"></path></svg>'
H2 = "margin: 0; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: clamp(1.9rem, 3.4vw, 2.75rem); line-height: 1.08; letter-spacing: -0.015em; text-wrap: balance"

# ---------- CSS ----------
css = r'''
.sit{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px}
.sit a{display:flex;flex-direction:column;gap:12px;background:#fff;border:2px solid #4E1A33;border-radius:20px;padding:20px;color:#4E1A33;text-decoration:none;transition:transform .2s ease,box-shadow .2s ease}
.sit a:hover{color:#4E1A33}
@media (hover:hover){.sit a:hover{transform:translateY(-3px);box-shadow:0 12px 26px rgba(78,26,51,.14)}}
.sit .si{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:14px;background:#EDE5F2;flex:none}
.sit .st{display:flex;flex-direction:column;gap:4px}
.sit strong{font-family:'Fraunces',Georgia,serif;font-weight:600;font-size:20px;line-height:1.15}
.sit .sd{font-size:15px;line-height:1.4;color:#6B4A5A}
@media (max-width:1080px){.sit{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:640px){.sit{grid-template-columns:minmax(0,1fr);gap:10px}.sit a{flex-direction:row;align-items:center;padding:14px 16px;gap:14px}.sit strong{font-size:18px}.sit .sd{font-size:14px}}
@media (prefers-reduced-motion:reduce){.sit a{transition:none}}
.idl a{display:inline-flex;align-items:center;min-height:40px;box-sizing:border-box;border:1px solid #A98398;border-radius:999px;padding:7px 14px;font-size:15px;line-height:1.3;color:#F7F0EB;text-decoration:none}
.idl a:hover{background:#F7F0EB;color:#4E1A33;border-color:#F7F0EB}
.idl a:focus-visible{outline:2px solid #F7F0EB;outline-offset:2px}
.occ{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.occ li{border:1px solid #A98398;border-radius:999px;padding:7px 14px;font-size:15px;line-height:1.3;color:#F7F0EB}
.cardlinks{margin-top:auto;display:flex;flex-direction:column;align-items:flex-start}
.cardlinks .alt{font-size:15px;font-weight:600;color:#6B4A5A;min-height:36px;display:inline-flex;align-items:center}
'''
rep('@media (prefers-reduced-motion:reduce){.slides>.sl{animation:none}.slides>.sl:nth-child(2){display:none}}\n',
    '@media (prefers-reduced-motion:reduce){.slides>.sl{animation:none}.slides>.sl:nth-child(2){display:none}}\n' + css.lstrip('\n'))

# ---------- 1. Entrada por situação (logo depois do topo) ----------
ICONS = {
 'gift': '<rect x="3" y="8" width="18" height="4" rx="1"></rect><path d="M12 8v13"></path><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"></path><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"></path>',
 'home': '<path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V21h14V9.5"></path><path d="M10 21v-6h4v6"></path>',
 'wrench': '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>',
 'box': '<path d="M21 8 12 3 3 8v8l9 5 9-5z"></path><path d="M3 8l9 5 9-5"></path><path d="M12 13v8"></path>',
 'bulb': '<path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V18h6v-1.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"></path>',
}
def sitcard(icon, title, desc, href):
    return (f'        <a href="{href}"><span class="si"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#4E1A33" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{ICONS[icon]}</svg></span>'
            f'<span class="st"><strong>{title}</strong><span class="sd">{desc}</span></span></a>')
sit = f'''  <!-- Situações -->
  <section id="situacoes" aria-labelledby="situacoes-t" style="border-top: 2px solid #4E1A33">
    <div style="max-width: 1160px; margin: 0 auto; padding: 56px 24px 64px; display: flex; flex-direction: column; gap: 28px">
      <div style="display: flex; flex-direction: column; gap: 10px; max-width: 680px">
        <h2 id="situacoes-t" style="{H2}">Do que você precisa?</h2>
        <p style="margin: 0; color: #6B4A5A; font-size: 18px">Escolha a sua situação. A conversa no WhatsApp já começa com o assunto, e a gente responde em geral em até 15 minutos.</p>
      </div>
      <nav class="sit" aria-label="Escolha a sua situação">
{sitcard('gift', 'Um presente', 'Chaveiro com nome, miniatura, uma lembrança para alguém especial.', wa('Olá! Vim pelo site da Lilla em 3D e quero um presente impresso em 3D.'))}
{sitcard('home', 'Algo útil pra casa', 'Organizador, suporte, gancho: aquilo que falta no seu cantinho.', wa('Olá! Vim pelo site da Lilla em 3D e quero uma peça útil para casa.'))}
{sitcard('wrench', 'Quebrou uma peça', 'Puxador, tampa, presilha. A gente faz uma nova.', '#reposicao')}
{sitcard('box', 'Brindes em quantidade', 'Para empresa, evento ou turma, com desconto a partir de 10.', '#brindes')}
{sitcard('bulb', 'Tenho uma ideia ou foto', 'Não sabe explicar direito? Mande a foto que a gente entende.', wa('Olá! Vim pelo site da Lilla em 3D. Tenho uma ideia e vou mandar uma foto ou desenho.'))}
      </nav>
    </div>
  </section>

  <!-- O que fazemos -->'''
rep('  <!-- O que fazemos -->', sit)
# o hero já tem bastante espaço embaixo; aproxima a nova seção
rep('<section id="topo" class="hero" style="max-width: 1160px; margin: 0 auto; padding: 32px 24px 88px">',
    '<section id="topo" class="hero" style="max-width: 1160px; margin: 0 auto; padding: 32px 24px 64px">')

# ---------- 2. "Quero parecida" em cada exemplo ----------
pat = re.compile(r'<a href="(https://wa\.me/5582981199900\?text=[^"]*?pe%C3%A7a%20%22([^"]*?)%22[^"]*)" style="margin-top: auto; align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600">Quero uma assim (<svg.*?</svg>)</a>')
def card_links(m):
    href, name_enc, svg = m.group(1), m.group(2), m.group(3)
    from urllib.parse import unquote
    name = unquote(name_enc)
    alt = wa(f'Olá! Vi no site da Lilla em 3D a peça "{name}" e quero uma parecida, com algumas mudanças.')
    return (f'<div class="cardlinks"><a href="{href}" style="display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600">Quero uma assim {svg}</a>'
            f'<a class="alt" href="{alt}">Quero parecida, do meu jeito</a></div>')
s, n = pat.subn(card_links, s)
assert n == 5, n
# destaque (escultura)
pat2 = re.compile(r'<a href="(https://wa\.me/5582981199900\?text=[^"]*?Escultura[^"]*)" style="align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600">Quero uma assim (<svg.*?</svg>)</a>')
alt_esc = wa('Olá! Vi no site da Lilla em 3D a peça "Escultura Sussurradora de Pássaros" e quero uma parecida, com algumas mudanças.')
s, n = pat2.subn(lambda m: f'<div style="display: flex; flex-direction: column; align-items: flex-start"><a href="{m.group(1)}" style="display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600">Quero uma assim {m.group(2)}</a><a href="{alt_esc}" style="font-size: 15px; font-weight: 600; color: #6B4A5A; min-height: 36px; display: inline-flex; align-items: center">Quero parecida, do meu jeito</a></div>', s)
assert n == 1, n

# ---------- 3. Bloco de reposição (entre exemplos e ideias) ----------
def step(n, title, desc):
    return f'''          <li style="display: flex; gap: 16px; align-items: flex-start">
            <span aria-hidden="true" style="flex: none; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 999px; background: #4E1A33; color: #F7F0EB; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 20px">{n}</span>
            <span style="display: flex; flex-direction: column; gap: 2px"><strong style="font-size: 18px">{title}</strong><span style="color: #6B4A5A; font-size: 16px">{desc}</span></span>
          </li>'''
repos = f'''  <!-- Reposição -->
  <section id="reposicao" style="border-top: 2px solid #4E1A33">
    <div style="max-width: 1160px; margin: 0 auto; padding: 80px 24px; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(380px, 100%), 1fr)); gap: 40px 64px; align-items: center">
      <div style="display: flex; flex-direction: column; gap: 18px; align-items: flex-start">
        <span style="font-size: 12px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #6B4A5A">Peças de reposição</span>
        <h2 style="{H2}">Quebrou uma peça? A gente faz outra.</h2>
        <p style="margin: 0; color: #6B4A5A; font-size: 18px; max-width: 32em">Puxador de gaveta, tampa, presilha, botão, suporte. Se a peça é de plástico e cabe na impressora, na maioria das vezes dá para fazer uma nova, sem precisar trocar o aparelho ou o móvel inteiro.</p>
        <a href="{wa('Olá! Vim pelo site da Lilla em 3D. Quebrou uma peça e quero fazer uma nova. Vou mandar as fotos.')}" style="display: inline-flex; align-items: center; gap: 10px; min-height: 56px; box-sizing: border-box; padding: 14px 26px; background: #4E1A33; color: #F7F0EB; font-weight: 600; font-size: 18px; text-decoration: none; border-radius: 999px">{BUBBLE} Mandar foto da peça</a>
      </div>
      <div style="background: #FFFFFF; border: 2px solid #4E1A33; border-radius: 24px; padding: clamp(22px, 4vw, 36px); display: flex; flex-direction: column; gap: 20px">
        <h3 style="margin: 0; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 22px; line-height: 1.2">O que mandar no WhatsApp</h3>
        <ol style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 18px">
{step(1, 'Uma foto da peça com uma moeda do lado', 'A moeda ajuda a gente a ver o tamanho certo.')}
{step(2, 'Uma foto de onde ela encaixa', 'Assim a gente vê como ela precisa ficar.')}
{step(3, 'Se der, traga a peça', 'Mesmo quebrada, ela ajuda a acertar as medidas.')}
        </ol>
      </div>
    </div>
  </section>

  <!-- Ideias -->'''
rep('  <!-- Ideias -->', repos)

# ---------- 4. Ideias clicáveis ----------
li_style = 'border: 1px solid #A98398; border-radius: 999px; padding: 7px 14px; font-size: 15px; line-height: 1.3; color: #F7F0EB'
def idea(m):
    t = m.group(1)
    return f'<li><a href="{wa("Olá! Vim pelo site da Lilla em 3D e quero: " + t + ".")}">{t}</a></li>'
s, n = re.subn(r'<li style="' + re.escape(li_style) + r'">([^<]+)</li>', idea, s)
assert n == 32, n
s, n = re.subn(r'<ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px"><li><a', '<ul class="idl" style="list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px"><li><a', s)
assert n == 4, n
rep('Algumas ideias para começar:</p>', 'Algumas ideias para começar. Toque numa delas para pedir pelo WhatsApp:</p>')

# ---------- 5. Como funciona: prévia antes de imprimir ----------
rep('<p style="margin: 0; color: #6B4A5A; font-size: 16px">Chame no WhatsApp com uma foto ou desenho de referência e o tamanho que você imagina.</p>',
    '<p style="margin: 0; color: #6B4A5A; font-size: 16px">Chame no WhatsApp com uma foto, desenho ou link de referência. Em geral, a gente responde em até 15 minutos.</p>')
rep('>Receba o orçamento</h3>', '>Orçamento e prévia</h3>')
rep('<p style="margin: 0; color: #6B4A5A; font-size: 16px">A gente responde com preço, cores e prazo. Em geral, sua peça fica pronta no mesmo dia.</p>',
    '<p style="margin: 0; color: #6B4A5A; font-size: 16px">A gente manda o preço, o prazo e uma imagem de como a peça vai ficar. Só imprime depois do seu ok.</p>')
rep('<p style="margin: 0; color: #6B4A5A; font-size: 16px">Sua peça sai da impressora já colorida, com várias cores na mesma impressão.</p>',
    '<p style="margin: 0; color: #6B4A5A; font-size: 16px">Sua peça sai da impressora já colorida, com até quatro cores. Em geral, fica pronta no mesmo dia.</p>')

# ---------- 6. Brindes (no lugar da faixa de quantidade) ----------
b0 = s.index('  <!-- Atléticas -->')
b1 = s.index('  <!-- Contato -->')
occ = ''.join(f'<li>{o}</li>' for o in ['Fim de ano', 'Feiras e agro shows', 'Inauguração', 'Aniversário da empresa', 'Lembrancinha de festa', 'Formatura'])
brindes = f'''  <!-- Brindes -->
  <section id="brindes" style="max-width: 1160px; margin: 0 auto; padding: 80px 24px">
    <div style="background: #4E1A33; color: #F7F0EB; border-radius: 28px; padding: clamp(28px, 5vw, 56px); display: grid; grid-template-columns: repeat(auto-fit, minmax(min(380px, 100%), 1fr)); align-items: center; gap: 28px 56px">
      <div style="display: flex; flex-direction: column; gap: 14px; min-width: 0">
        <span style="font-size: 12px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #D9C4D0">Para empresas e eventos</span>
        <h2 style="margin: 0; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: clamp(1.8rem, 3.2vw, 2.6rem); line-height: 1.08; letter-spacing: -0.015em; text-wrap: balance">Brindes com a cara da sua marca ou da sua festa</h2>
        <p style="margin: 0; color: #EADDE6; font-size: 18px; max-width: 34em">Chaveiro com logo, display de Pix, plaquinha de mesa, porta-cartão, troféu, lembrancinha. A partir de 10 peças o pedido tem desconto, e você aprova a prévia antes de a gente produzir o lote.</p>
      </div>
      <div style="display: flex; flex-direction: column; gap: 22px; align-items: flex-start; min-width: 0">
        <ul class="occ" aria-label="Ocasiões">{occ}</ul>
        <a href="{wa('Olá! Vim pelo site da Lilla em 3D e quero um orçamento de brindes.')}" style="display: inline-flex; align-items: center; gap: 10px; min-height: 52px; box-sizing: border-box; padding: 12px 26px; background: #F7F0EB; color: #4E1A33; font-weight: 700; font-size: 18px; text-decoration: none; border-radius: 999px">Pedir orçamento de brindes</a>
      </div>
    </div>
  </section>

'''
s = s[:b0] + brindes + s[b1:]

# ---------- 7. Dúvidas ----------
rep('Não achou a sua aqui? Pergunte no WhatsApp, a gente responde rápido.', 'Não achou a sua aqui? Pergunte no WhatsApp. Em geral, a gente responde em até 15 minutos.')
faq_tpl = re.search(r'          <details class="faq".*?</details>\n', s, re.S).group(0)
def faq(q, a):
    t = re.sub(r'(<summary[^>]*>)[^<]+(<svg)', lambda m: m.group(1) + q + ' ' + m.group(2), faq_tpl, count=1)
    return re.sub(r'(<p style="margin: 0 0 20px; color: #6B4A5A; max-width: 38em">)[^<]+(</p>)', lambda m: m.group(1) + a + m.group(2), t, count=1)
novos = (faq('Preciso ter um arquivo 3D?', 'Não. Uma foto, um desenho, um link de referência ou só a explicação já servem. A gente cuida do resto.')
         + faq('Mandar mensagem já confirma o pedido?', 'Não. Primeiro a gente manda o orçamento e uma imagem de como a peça vai ficar. Só começa a imprimir depois do seu ok.'))
i = s.index(faq_tpl) + len(faq_tpl)   # depois de "Posso pedir algo que não está no site?"
s = s[:i] + novos + s[i:]

# ---------- 8. Formulário mais guiado ----------
rep('<p style="margin: 0; color: #6B4A5A; font-size: 18px; max-width: 28em">Quem responde é a Lídice, que acompanha o seu pedido do orçamento à entrega.</p>',
    '<p style="margin: 0; color: #6B4A5A; font-size: 18px; max-width: 28em">Quem responde é a Lídice, em geral em até 15 minutos, e ela acompanha o seu pedido do orçamento à entrega.</p>')
def chips(name, opts, checked=None):
    out = []
    for o in opts:
        val = o[1] if isinstance(o, tuple) else o
        lab = o[0] if isinstance(o, tuple) else o
        ck = ' checked' if val == checked else ''
        out.append(f'<label class="chip"><input type="radio" name="{name}" value="{val}"{ck}><span>{lab}</span></label>')
    return '<div style="display: flex; flex-wrap: wrap; gap: 8px">' + ''.join(out) + '</div>'
old_t = re.search(r'<div style="display: flex; flex-wrap: wrap; gap: 8px"><label class="chip"><input type="radio" name="tamanho".*?</div>', s).group(0)
s = s.replace(old_t, chips('tamanho', [('Uma moeda', 'Do tamanho de uma moeda'), 'Cabe na mão', ('Um celular', 'Do tamanho de um celular'), ('Um palmo (até 25 cm)', 'Um palmo, até 25 cm'), 'Não sei'], 'Não sei'))
prazo = f'''        <fieldset style="margin: 0; padding: 0; border: 0; display: flex; flex-direction: column; gap: 8px">
          <legend style="padding: 0 0 8px; font-weight: 600; font-size: 15px; color: #4E1A33">Pra quando?</legend>
          {chips('prazo', ['Hoje', 'Esta semana', 'Sem pressa'])}
        </fieldset>
        <div style="display: flex; flex-direction: column; gap: 8px">
          <label for="pedido-ref" style="font-weight: 600; font-size: 15px; color: #4E1A33">Tem alguma referência? (opcional)</label>
          <input class="fld" id="pedido-ref" name="ref" type="text" placeholder="Cole um link (Pinterest, MakerWorld, Instagram) ou diga que vai mandar foto">
        </div>
'''
rep('        <div style="display: flex; flex-wrap: wrap; gap: 16px">\n          <div style="flex: 2 1 200px;',
    prazo + '        <div style="display: flex; flex-wrap: wrap; gap: 16px">\n          <div style="flex: 2 1 200px;')
rep('        <a id="pedido-enviar"',
    '        <p style="margin: -6px 0 0; font-size: 15px; color: #6B4A5A">Não precisa ter tudo: só a ideia já serve.</p>\n        <a id="pedido-enviar"')

open(P, 'w', encoding='utf-8').write(s)
print('pro4 ok')
