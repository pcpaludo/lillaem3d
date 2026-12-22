"""Recorta a peca de uma foto de celular e guarda em recortes/<nome>.webp, ja com a luz acertada.

Uso: python3 recorte.py foto.jpg nome branco|preto|cinza|cor [x0 y0 x1 y1]
     x0 y0 x1 y1: caixa em volta da peca, de 0 a 1. Sem ela, usa a foto inteira.
Precisa de: pip install onnxruntime opencv-python-headless numpy pymatting pillow
e do modelo BiRefNet em birefnet.onnx (BiRefNet-general-epoch_244.onnx, nas releases do projeto rembg no GitHub),
nesta pasta ou no caminho da variavel BIREFNET. Usa uns 9 GB de memoria.
"""
import sys, os
import numpy as np, cv2, onnxruntime as ort
from PIL import Image
from cena import B, limpa_mascara, frente, ruido, branco, curva, local, recorta
from pecas_cfg import TR

def mascara(rgb):
    h, w = rgb.shape[:2]; n = 1024
    x = cv2.resize(rgb, (n, n), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    x = (x - np.array([.485, .456, .406], np.float32)) / np.array([.229, .224, .225], np.float32)
    o = ort.SessionOptions(); o.enable_cpu_mem_arena = False; o.enable_mem_pattern = False
    s = ort.InferenceSession(os.environ.get('BIREFNET', B + 'birefnet.onnx'), o, providers=['CPUExecutionProvider'])
    y = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None]}); y = y[-1] if y[-1].ndim == 4 else y[0]; y = y[0, 0]
    y = 1 / (1 + np.exp(-y)) if (y.min() < -.01 or y.max() > 1.01) else y
    return cv2.resize(y.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC).clip(0, 1)

if __name__ == '__main__':
    foto, nome, tipo = sys.argv[1:4]; x0, y0, x1, y1 = [float(v) for v in sys.argv[4:8]] or (0, 0, 1, 1)
    im = cv2.imread(foto)[..., ::-1]; H, W = im.shape[:2]; c = im[int(y0*H):int(y1*H), int(x0*W):int(x1*W)]
    m = limpa_mascara(mascara(c)); f = frente(c.copy(), m); t = TR[tipo]
    if t['rd']: f = ruido(f, t['rd'])
    if t['wb']: f = branco(f, m, pct=(40, 97))
    if t['pts']: f = curva(f, m, t['pts'], sat=t['sat'])
    f = local(f, m, .012, t['loc'])
    if tipo == 'branco': f = np.clip(f * np.array([1.0, .992, .975], np.float32), 0, 1)
    f, m = recorta(f, m); im = Image.fromarray((np.dstack([f, m]) * 255).astype(np.uint8), 'RGBA'); k = max(im.size)
    if k > 1900: im = im.resize((round(im.width*1900/k), round(im.height*1900/k)), Image.LANCZOS)
    im.save(B + f'recortes/{nome}.webp', quality=93, alpha_quality=100); print('recortes/' + nome + '.webp', im.size)
