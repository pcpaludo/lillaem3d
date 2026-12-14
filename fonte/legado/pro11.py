"""12/12: tirar a promessa de "pronta no mesmo dia" do site. Roda depois do pro10."""
P = '/home/claude/lilla/project/Main.dc.html'
s = open(P, encoding='utf-8').read()
for old, new in (
    ('color: #4E1A33">Mesmo dia</dt>', 'color: #4E1A33">Até 15 min</dt>'),
    ('color: #6B4A5A">é o prazo da maioria das peças</dd>', 'color: #6B4A5A">para responder no WhatsApp, em geral</dd>'),
    ('já colorida, com até quatro cores. Em geral, fica pronta no mesmo dia.</p>', 'já colorida, com até quatro cores, do jeito que você aprovou na prévia.</p>'),
    ('Em geral, a peça fica pronta no mesmo dia. O prazo certo do seu pedido vai junto com o orçamento.',
     'Depende do tamanho, dos detalhes e da quantidade. O prazo certo do seu pedido vai junto com o orçamento.'),
):
    assert s.count(old) == 1, old
    s = s.replace(old, new)
assert 'mesmo dia' not in s.lower()
open(P, 'w', encoding='utf-8').write(s)
print('pro11 ok')
