import sys, json, math, time; sys.path.insert(0, '/home/claude/salsicha/render')
import numpy as np, cv2
import cena
t0 = time.time()
az, el, roll, logd, s, cx, cy = json.load(open('/home/claude/salsicha/render/camera.json'))
d = math.exp(logd)
K = 4  # ajuste foi feito em 450x800; saída com 2x de superamostragem
# recorte final em coordenadas da foto 900x1600: x de -70 a 920 e y de 199 a 1189 (990 x 990)
X0, Y0, LADO = -110, 164, 1060
W, H = LADO*2, LADO*2
cam = cena.camera(az, el, roll, d, s*d*K, (cx*2 - X0)*2, (cy*2 - Y0)*2)
z, n = cena.render(cam, W, H, normais=True)
obj = np.isfinite(z)
C, r, u, f = cam[0:3], cam[3:6], cam[6:9], cam[9:12]
F, ccx, ccy = cam[12], cam[13], cam[14]
print('render', round(time.time()-t0, 1), 's')

# ---------- chão: interseção do raio de cada pixel com o plano z = 0
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
dirs = (f[None, None, :] + ((xs[..., None] + .5 - ccx) / F) * r[None, None, :] - ((ys[..., None] + .5 - ccy) / F) * u[None, None, :]).astype(np.float32)
tt = -C[2] / np.where(np.abs(dirs[..., 2]) < 1e-6, -1e-6, dirs[..., 2])
gx = (C[0] + tt * dirs[..., 0]).astype(np.float32); gy = (C[1] + tt * dirs[..., 1]).astype(np.float32)
chao_ok = tt > 0
dist_chao = np.where(chao_ok, tt * np.linalg.norm(dirs, axis=2), 1e9).astype(np.float32)

# ---------- sombra: altura da face de baixo vista de baixo (quase ortográfica)
ppm = 2.0; TW, TH = 700, 900  # 350 x 450 mm em volta da peça
camb = np.array([0, 0, -100000.0,  1, 0, 0,  0, -1, 0,  0, 0, 1,  100000.0*ppm, TW/2, TH/2], np.float64)
zb, _ = cena.render(camb, TW, TH)
alt = np.where(np.isfinite(zb), zb - 100000.0, np.inf)  # altura da face de baixo (mm)
pegada = np.isfinite(alt).astype(np.float32)
contato = (alt < 4).astype(np.float32)
s1 = cv2.GaussianBlur(contato, (0, 0), 2.5*ppm) * 1.0
s2 = cv2.GaussianBlur(pegada, (0, 0), 18*ppm) * 0.75
sombra_top = np.clip(1 - (1 - s1) * (1 - s2), 0, 1)
mx = (gx * ppm + TW/2).astype(np.float32); my = (-gy * ppm + TH/2).astype(np.float32)
sombra = cv2.remap(sombra_top, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
sombra[~chao_ok] = 0

# ---------- chão em lilás claro com grade de mesa em perspectiva (linhas a cada 20 mm)
base = np.array([240, 227, 236], np.float32)  # BGR do #ECE3F0
passo = 20.0
fx_ = np.abs(((gx / passo) + .5) % 1 - .5) * passo; fy_ = np.abs(((gy / passo) + .5) % 1 - .5) * passo
px_mm = np.maximum(dist_chao / F, 1e-4)  # mm por pixel naquele ponto do chão
largura = px_mm * 1.1
linha = np.clip(1 - np.minimum(fx_, fy_) / largura, 0, 1)
desbota = np.clip(1 - (dist_chao - 250) / 900, 0, 1)
linha *= desbota * 0.10
fundo = base[None, None, :] * (1 - linha[..., None]) + np.array([51, 26, 78], np.float32)[None, None, :] * linha[..., None]
vinheta = np.clip(1 - 0.08 * (((xs - W/2) / (W/2))**2 + ((ys - H*.5) / (H*.6))**2), .85, 1)
fundo = fundo * vinheta[..., None]
fundo = fundo * (1 - 0.62 * np.clip(sombra, 0, 1)[..., None])

# ---------- peça: argila lilás com luz principal, preenchimento e borda
nrm = n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-6)
# garantir normal virada para a câmera
viewd = dirs / np.linalg.norm(dirs, axis=2, keepdims=True)
dotv = (nrm * viewd).sum(2)
nrm = np.where((dotv > 0)[..., None], -nrm, nrm)
up = np.array([0, 0, 1.0])
L1 = -0.65*r + 0.9*up - 0.55*f; L1 /= np.linalg.norm(L1)
L2 = 0.8*r + 0.25*up - 0.4*f; L2 /= np.linalg.norm(L2)
dif1 = np.clip((nrm * L1).sum(2), 0, 1); dif2 = np.clip((nrm * L2).sum(2), 0, 1)
hemi = 0.5 + 0.5 * nrm[..., 2]
Hh = (L1 - viewd); Hh /= np.linalg.norm(Hh, axis=2, keepdims=True)
spec = np.clip((nrm * Hh).sum(2), 0, 1) ** 48
borda = np.clip(1 - np.abs((nrm * viewd).sum(2)), 0, 1) ** 3
cor = np.array([196, 150, 168], np.float32)  # BGR de um lilás argila (#A896C4)
luz = 0.30 + 0.55 * dif1 + 0.18 * dif2 + 0.22 * hemi
peca = cor[None, None, :] * luz[..., None] + 255 * (0.22 * spec + 0.10 * borda)[..., None]
# oclusão simples pelo buffer de profundidade
zz = np.where(obj, z, np.nan).astype(np.float32)
zf = np.where(obj, z, 0).astype(np.float32); wf = obj.astype(np.float32)
zm = cv2.GaussianBlur(zf, (0, 0), 6*K) / np.maximum(cv2.GaussianBlur(wf, (0, 0), 6*K), 1e-4)
oc = np.clip((zf - zm) / 6.0, 0, 1)  # pontos mais fundos que os vizinhos escurecem
peca = peca * (1 - 0.45 * oc[..., None])
img = np.where(obj[..., None], peca, fundo)
img = np.clip(img, 0, 255).astype(np.uint8)
out = cv2.resize(img, (W // 2, H // 2), interpolation=cv2.INTER_AREA)  # 900x1600
cv2.imwrite('/home/claude/salsicha/render/previa-quadrada.png', out)
m = cv2.resize(obj.astype(np.uint8) * 255, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
cv2.imwrite('/home/claude/salsicha/render/previa-quadrada-mascara.png', m)
print('pronto', round(time.time()-t0, 1), 's')
