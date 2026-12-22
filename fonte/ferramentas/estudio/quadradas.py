"""Fotos quadradas de todas as pecas, para o catalogo do WhatsApp e o Google. Saida: fonte/instagram/pronto/quadradas/"""
from finais import *
from borda import jesus, grupo
from ig_nicho import K
D = os.path.join(B, '..', '..', 'instagram', 'pronto', 'quadradas', ''); os.makedirs(D, exist_ok=True); N = 1080
X = {'salsicha': dict(alt=.66, larg=.86, base=.80), 'vila': dict(alt=.88, larg=.90, base=.94), 'organizador-controles': dict(alt=.5, larg=.88, base=.60)}
for n, aj in {**K, **X}.items():
    pc, tipo, pk, cor, _, mk = C[n]; k = dict(mk); k.update(aj); k['larg'] = min(k['larg'], .84); k['alt'] = min(k['alt'], .84); k['base'] = min(k['base'], .93)
    f, m = pega(pc); salva(monta(f, m, cor, N, N, **k), D + n + '.jpg', 93)
salva(jesus(N, N, .80, .665), D + 'jesus-sentado.jpg', 93)
print(len(os.listdir(D)))
