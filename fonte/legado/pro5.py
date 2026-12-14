"""09/12: cartão 'A sua ideia entra aqui' preenchido e menos caixas com borda escura.
Roda depois do pro4."""
P = '/home/claude/lilla/project/Main.dc.html'
s = open(P, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (old[:90], s.count(old))
    s = s.replace(old, new)

# ---------- 1. Cartão "A sua ideia entra aqui" ----------
FLOWER = ('<svg aria-hidden="true" width="56" height="56" viewBox="78 78 244 244">'
          '<path d="M200 200C174 174 130 98 200 82L200 200ZM200 200C226 174 302 130 318 200L200 200ZM200 200C226 226 270 302 200 318L200 200ZM200 200C174 226 98 270 82 200L200 200Z" fill="#BEABC9"></path>'
          '<path d="M200 200C226 174 270 98 200 82L200 200ZM200 200C226 226 302 270 318 200L200 200ZM200 200C174 226 130 302 200 318L200 200ZM200 200C174 174 98 130 82 200L200 200Z" fill="#9479B0"></path>'
          '<circle cx="200" cy="200" r="13" fill="#F7F0EB"></circle></svg>')
CHECK = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#BEABC9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="flex: none; margin-top: 3px"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>'
def item(t):
    return f'<li style="display: flex; gap: 10px; align-items: flex-start">{CHECK}<span>{t}</span></li>'
lista = ('<div style="display: flex; flex-direction: column; gap: 10px; padding-top: 18px; border-top: 1px solid #7A4A63">'
         '<span style="font-size: 12px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #D9C4D0">Mande o que tiver</span>'
         '<ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; font-size: 16px; line-height: 1.4; color: #F7F0EB">'
         + item('Uma foto, um print ou um desenho') + item('O tamanho, mesmo que aproximado') + item('A cor e a quantidade') +
         '</ul></div>')
old_ideia = '<div style="display: flex; flex-direction: column; gap: 14px">\n            <h3 style="margin: 0; font-family: \'Fraunces\', Georgia, serif; font-weight: 600; font-size: clamp(1.9rem, 3vw, 2.5rem); line-height: 1.05; letter-spacing: -0.015em; text-wrap: balance">A sua ideia entra aqui.</h3>'
rep(old_ideia, '<div style="display: flex; flex-direction: column; gap: 14px">\n            ' + FLOWER + '\n            <h3 style="margin: 0; font-family: \'Fraunces\', Georgia, serif; font-weight: 600; font-size: clamp(1.9rem, 3vw, 2.5rem); line-height: 1.05; letter-spacing: -0.015em; text-wrap: balance">A sua ideia entra aqui.</h3>')
old_p = '<p style="margin: 0; color: #EADDE6; font-size: 18px">Ela não precisa estar nesta página. Mande uma foto, um desenho ou só explique o que você precisa.</p>\n          </div>'
rep(old_p, '<p style="margin: 0; color: #EADDE6; font-size: 18px">Ela não precisa estar nesta página. Mande uma foto, um desenho ou só explique o que você precisa.</p>\n          </div>\n          ' + lista)

# ---------- 2. Menos caixas ----------
# Como funciona: sem caixa, só uma linha lilás em cima de cada passo
rep('<li style="background: #FFFFFF; border: 2px solid #4E1A33; border-radius: 20px; padding: 24px; display: flex; flex-direction: column; gap: 10px">',
    '<li style="border-top: 3px solid #BEABC9; padding: 20px 4px 0; display: flex; flex-direction: column; gap: 10px">', count=4)
# Reposição: caixa branca sem borda escura, com sombra suave
rep('<div style="background: #FFFFFF; border: 2px solid #4E1A33; border-radius: 24px; padding: clamp(22px, 4vw, 36px); display: flex; flex-direction: column; gap: 20px">\n        <h3 style="margin: 0; font-family: \'Fraunces\', Georgia, serif; font-weight: 600; font-size: 22px; line-height: 1.2">O que mandar no WhatsApp</h3>',
    '<div style="background: #FFFFFF; border-radius: 24px; padding: clamp(22px, 4vw, 36px); display: flex; flex-direction: column; gap: 20px; box-shadow: 0 18px 40px rgba(78, 26, 51, 0.10)">\n        <h3 style="margin: 0; font-family: \'Fraunces\', Georgia, serif; font-weight: 600; font-size: 22px; line-height: 1.2">O que mandar no WhatsApp</h3>')
# Situações: borda clara, escurece ao passar o mouse
rep('.sit a{display:flex;flex-direction:column;gap:12px;background:#fff;border:2px solid #4E1A33;',
    '.sit a{display:flex;flex-direction:column;gap:12px;background:#fff;border:2px solid #E3D6DC;')
rep('.sit a:hover{color:#4E1A33}', '.sit a:hover{color:#4E1A33;border-color:#4E1A33}')

open(P, 'w', encoding='utf-8').write(s)
print('pro5 ok')
