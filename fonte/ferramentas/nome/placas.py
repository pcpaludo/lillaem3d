"""Fotos das peças com nome, sem o nome: o site escreve por cima o nome que a pessoa digita.

Uso: python3 placas.py        refaz fonte/img/previa-nome-*.jpg e fonte/dados/previas.json
     python3 placas.py prova  grava também /tmp/prova-nome.jpg, com LILLA e um nome comprido escritos do jeito do site

O desenho de cada peça diz a altura da letra (PECAS) e a foto diz onde ela cai: a matriz leva os milímetros da plaquinha
(centro do nome, linha de base) para os pontos da foto. As matrizes de RECORTE foram achadas encaixando o LILLA do desenho
no LILLA fotografado; na onda e no estojo a sobreposição passou de 94%.
As letras são as mesmas do desenho: Lora 600 na cruz, Poppins Bold na onda e no estojo, sem ajuste de espaço entre pares.
"""
import json, sys, os.path as p
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
AQUI = p.dirname(p.abspath(__file__)); FONTE = p.dirname(p.dirname(AQUI))
sys.path.insert(0, p.join(FONTE, 'ferramentas', 'estudio'))
import finais, janela

# altura máxima da letra e largura útil dividida pelo fator do desenho, em mm: a letra tem min(alto, largo / número de letras)
PECAS = {'cruz': (8.5, 74 / .96), 'onda': (6.2, 108 / .93), 'estojo': (17, 138 / .93)}
RECORTE = {
    'cruz': np.array([[12.83556, .235294, 544.99556], [-.272591, 13.552935, 1817.4341]]),
    'onda': np.array([[7.501529, -.346529, 813.710961], [-.665361, 6.626058, 1483.04335]]),
    'estojo': np.array([[5.668217, -.335437, 658.640537], [.615345, 5.585711, 237.566647]]),
}
TTF = {'cruz': '/tmp/Lora-600.ttf', 'onda': '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf', 'estojo': '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'}
CAP = {'cruz': .700, 'onda': .705, 'estojo': .705}
H3 = lambda m: np.vstack([m, [0, 0, 1]])


def letras(nome, texto, A, forma, engorda=0.0):
    """Onde o texto cai na foto, de 0 a 1."""
    alto, largo = PECAS[nome]; alt = min(alto, largo / len(texto)); k = 20; f = ImageFont.truetype(TTF[nome], round(alt / CAP[nome] * k))
    larg = sum(f.getlength(c) for c in texto); W, H = int(larg + 200), int(alt * k * 2 + 200); b = int(alt * k * 1.5 + 100); x = 100.0
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    for c in texto: d.text((x, b), c, font=f, fill=255, anchor='ls'); x += f.getlength(c)
    m = np.asarray(im)
    if engorda: m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(engorda * k) * 2 + 1,) * 2))
    M = H3(A) @ np.array([[1 / k, 0, -(100 + larg / 2) / k], [0, 1 / k, -b / k], [0, 0, 1]])
    return cv2.warpAffine(m, M[:2].astype(np.float32), (forma[1], forma[0]), flags=cv2.INTER_AREA).astype(np.float32) / 255


def alisar(img, m, grau=2, anel=38):
    """Troca a região marcada pela superfície suave que passa pelo que está em volta, com o mesmo grão."""
    u = (np.clip(img, 0, 1) * 255).astype(np.uint8) if img.dtype != np.uint8 else img; a = u.astype(np.float32)
    dentro = cv2.dilate((m > .02).astype(np.uint8), np.ones((5, 5), np.uint8)); fora = cv2.dilate(dentro, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (anel, anel))) - dentro
    y, x = np.where(fora > 0); yc, xc = y.mean(), x.mean(); s = max(np.ptp(x), np.ptp(y))
    base = lambda y, x: np.stack([((x - xc) / s) ** i * ((y - yc) / s) ** j for i in range(grau + 1) for j in range(grau + 1 - i)], 1)
    B = base(y, x); yy, xx = np.where(dentro > 0); D = base(yy, xx); peso = cv2.GaussianBlur(dentro.astype(np.float32), (0, 0), 2.5)[yy, xx][:, None]; r = a.copy(); rng = np.random.default_rng(5)
    for _ in range(1):
        c, *_ = np.linalg.lstsq(B, a[y, x], rcond=None); dv = np.abs(a[y, x] - B @ c).max(1); ok = dv < np.percentile(dv, 85); c, *_ = np.linalg.lstsq(B[ok], a[y, x][ok], rcond=None)
    g = cv2.GaussianBlur(rng.normal(0, 1, a.shape[:2]).astype(np.float32), (0, 0), .8)[yy, xx][:, None] * 1.6
    novo = D @ c + g; r[yy, xx] = novo * np.clip(peso * 1.6, 0, 1) + a[yy, xx] * (1 - np.clip(peso * 1.6, 0, 1))
    return r.clip(0, 255).astype(np.uint8)


def limpar_recorte(nome, arquivo, m):
    f, a = finais.pega(arquivo); return alisar(f[..., :3], m).astype(np.float32) / 255, a


def fazer(limpo=True):
    saida = {}
    # cruz: a cena da mesa com luz de janela, 1,8 vez maior que a foto do site
    n, A = 'cruz-florida-frente', RECORTE['cruz']; f, a = finais.pega(n); W, H = 2160, 2700; alt, cx, base = .68, .485, .885
    if limpo: f, a = limpar_recorte('cruz', n, np.maximum(letras('cruz', 'LILLA', A, a.shape, .9), caixa(A, a.shape, -18.6, 18.4, -9.6, .9)))
    e = alt * H / f.shape[0]; nw, nh = round(f.shape[1] * e), round(f.shape[0] * e); T = np.array([[e, 0, round(cx * W - nw / 2)], [0, e, round(base * H) - nh], [0, 0, 1]])
    guarda = janela.pega; janela.pega = lambda _: (f, a); im = janela.monta(n, W, H, alt, cx, base, .47); janela.pega = guarda
    saida['cruz'] = (im, (T @ H3(A))[:2], (400, 1884, 1270, 560))
    # onda: a foto do Instagram, que é a maior que temos
    im = np.array(Image.open(p.join(FONTE, 'instagram', 'fotos', 'onda-frente-vazia.jpg')).convert('RGB')); A = RECORTE['onda']
    if limpo: im = alisar(im, letras('onda', 'LILLA', A, im.shape, .75), 2, 13)
    saida['onda'] = (im, A, (345, 1180, 940, 415))
    # estojo: aberto, visto de cima, 1,3 vez maior que a foto do site
    n, A = 'estojo-aberto', RECORTE['estojo']; f, a = finais.pega(n); pc, tipo, pk, cor, (W, H), mk = finais.C[n]; W, H = int(W * 1.3), int(H * 1.3); mk = dict(mk)
    if limpo: f, a = limpar_recorte('estojo', n, letras('estojo', 'LILLA', A, a.shape, 1.0))
    e = min(mk['alt'] * H / a.shape[0], mk['larg'] * W / a.shape[1]); nh, nw = int(a.shape[0] * e), int(a.shape[1] * e); T = np.array([[e, 0, int(.5 * W - nw / 2)], [0, e, int(mk['base'] * H) - nh], [0, 0, 1]])
    saida['estojo'] = (finais.monta(f, a, cor, W, H, **mk), (T @ H3(A))[:2], (170, 462, 1270, 560))
    return saida


def caixa(A, forma, x0, x1, y0, y1):
    q = (H3(A) @ np.array([[x0, x1, x1, x0], [y0, y0, y1, y1], [1, 1, 1, 1.0]]))[:2].T; m = np.zeros(forma[:2], np.uint8); cv2.fillPoly(m, [np.round(q).astype(np.int32)], 255); return m.astype(np.float32) / 255


if __name__ == '__main__':
    dados = {'_leia': 'Gerado por fonte/ferramentas/nome/placas.py. matriz: de mm (centro do nome, linha de base) para ponto da foto. alto e largo: a letra tem min(alto, largo / letras) mm.'}
    limpas = fazer()
    for n, (im, A, (x, y, w, h)) in limpas.items():
        c = im[y:y + h, x:x + w]; A = A.copy(); A[0, 2] -= x; A[1, 2] -= y
        Image.fromarray(c).save(p.join(FONTE, 'img', f'previa-nome-{n}.jpg'), quality=90, optimize=True)
        dados[n] = {'larg': w, 'alt': h, 'matriz': [round(float(v), 4) for v in (A[0, 0], A[1, 0], A[0, 1], A[1, 1], A[0, 2], A[1, 2])], 'alto': PECAS[n][0], 'largo': round(PECAS[n][1], 3), 'cap': CAP[n], 'letra': 'cruz' if n == 'cruz' else 'placa'}
        print(n, c.shape, dados[n]['matriz'])
    json.dump(dados, open(p.join(FONTE, 'dados', 'previas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if 'prova' in sys.argv:
        orig = fazer(False); fila = []
        for n, (im, A, (x, y, w, h)) in orig.items():
            a = im[y:y + h, x:x + w]; b = limpas[n][0][y:y + h, x:x + w].copy(); A2 = A.copy(); A2[0, 2] -= x; A2[1, 2] -= y
            t = letras(n, 'LILLA', A2, b.shape)[..., None]; c = (b * (1 - t) + np.array({'cruz': (40, 25, 20), 'onda': (245, 245, 245), 'estojo': (80, 40, 120)}[n]) * t).astype(np.uint8)
            fila.append(np.hstack([cv2.resize(v, (900, int(900 * h / w)), interpolation=cv2.INTER_AREA) for v in (a, b, c)]))
        Image.fromarray(np.vstack(fila)).save('/tmp/prova-nome.jpg', quality=88)
