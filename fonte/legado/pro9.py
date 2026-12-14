"""12/12: WhatsApp novo da Lilla em 3D, (66) 99209-6109. Roda por último."""
P = '/home/claude/lilla/project/Main.dc.html'
s = open(P, encoding='utf-8').read()
n = s.count('5582981199900')
for old, new in (('5582981199900', '5566992096109'),
                 ('+55 82 98119-9900', '+55 66 99209-6109'),
                 ('(82) 98119-9900', '(66) 99209-6109'),
                 ('82 98119-9900', '66 99209-6109')):
    s = s.replace(old, new)
assert '98119' not in s and '81199900' not in s
open(P, 'w', encoding='utf-8').write(s)
print('pro9 ok, links trocados:', n)
