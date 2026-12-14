"""Recorta uma janela de uma foto com fundo de estúdio. Onde a janela passa da foto, completa com o
fundo (mediana do fundo na mesma linha ou coluna, sem pegar a peça), e não estica a peça.
uso: recorte2.py foto mascara saida x0 y0 largura altura saida_largura saida_altura"""
import sys, cv2, numpy as np
foto, masc, sai = sys.argv[1:4]
x0, y0, w, h, ow, oh = map(int, sys.argv[4:10])
im = cv2.imread(foto).astype(np.float32)
m = cv2.imread(masc, 0) > 40
m = cv2.dilate(m.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0  # folga em volta da peça e da sombra próxima
H, W = m.shape
L, T = max(0, -x0), max(0, -y0)
R, B = max(0, x0 + w - W), max(0, y0 + h - H)
can = np.zeros((H + T + B, W + L + R, 3), np.float32)
can[T:T + H, L:L + W] = im
faixa = 120
def mediana_linhas(xa, xb):
    out = np.full((H, 3), np.nan, np.float32)
    for y in range(H):
        sel = ~m[y, xa:xb]
        if sel.sum() >= 20:
            out[y] = np.median(im[y, xa:xb][sel], axis=0)
        else:  # a peça cobre a faixa: usar o fundo da linha inteira
            sel = ~m[y]
            if sel.sum() >= 20: out[y] = np.median(im[y][sel], axis=0)
    ok = ~np.isnan(out[:, 0])
    for c in range(3):  # completar linhas sem fundo nenhum pelos vizinhos
        out[:, c] = np.interp(np.arange(H), np.nonzero(ok)[0], out[ok, c])
    return cv2.GaussianBlur(out[:, None, :], (0, 0), sigmaX=0.1, sigmaY=6)[:, 0, :]
if L: can[T:T + H, :L] = mediana_linhas(0, faixa)[:, None, :]
if R: can[T:T + H, L + W:] = mediana_linhas(W - faixa, W)[:, None, :]
def suave(linha):  # tira listras verticais da extensão de cima e de baixo
    return cv2.GaussianBlur(linha[None], (0, 0), sigmaX=25, sigmaY=0.1)[0]
if T: can[:T] = suave(np.median(can[T:T + faixa], axis=0))[None]
if B: can[T + H:] = suave(np.median(can[T + H - faixa:T + H], axis=0))[None]
# suavizar a emenda
if L or R or T or B:
    emenda = np.zeros(can.shape[:2], np.uint8)
    if L: emenda[:, max(0, L - 6):L + 6] = 1
    if R: emenda[:, L + W - 6:L + W + 6] = 1
    if T: emenda[max(0, T - 6):T + 6, :] = 1
    if B: emenda[T + H - 6:T + H + 6, :] = 1
    peca = np.zeros(can.shape[:2], np.uint8); peca[T:T + H, L:L + W] = (cv2.imread(masc, 0) > 40)
    emenda &= (1 - cv2.dilate(peca, np.ones((9, 9), np.uint8)))
    borrada = cv2.GaussianBlur(can, (0, 0), 4)
    can = np.where(emenda[..., None] > 0, borrada, can)
crop = can[y0 + T:y0 + T + h, x0 + L:x0 + L + w]
out = cv2.resize(crop, (ow, oh), interpolation=cv2.INTER_AREA if ow < w else cv2.INTER_CUBIC)
cv2.imwrite(sai, np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
print(sai, out.shape)
