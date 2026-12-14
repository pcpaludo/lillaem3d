import sys, time, json, math; sys.path.insert(0,'/home/claude/salsicha/render')
import numpy as np, cv2
from scipy.optimize import minimize
import cena
W, H = 450, 800
alvo = cv2.resize(cv2.imread('/home/claude/salsicha/render/foto1_mascara_rapida.png', 0), (W, H), interpolation=cv2.INTER_AREA) > 127
def iou(p):
    az, el, roll, logd, s, cx, cy = p
    d = math.exp(logd)
    z, _ = cena.render(cena.camera(az, el, roll, d, s*d, cx, cy), W, H)
    m = np.isfinite(z)
    inter = np.logical_and(m, alvo).sum(); uni = np.logical_or(m, alvo).sum()
    return inter / max(uni, 1)
melhor = None
t = time.time()
for az in (-15, 0, 15):
    for el in (15, 30):
        p0 = [az, el, 0, math.log(600), 2.2, 225, 345]
        r = minimize(lambda p: -iou(p), p0, method='Nelder-Mead', options={'maxiter': 120, 'xatol': 0.05, 'fatol': 1e-4, 'initial_simplex': None})
        print('inicio', az, el, '->', round(-r.fun, 4), np.round(r.x, 3), f'{time.time()-t:.0f}s', flush=True)
        if melhor is None or r.fun < melhor.fun: melhor = r
r = minimize(lambda p: -iou(p), melhor.x, method='Nelder-Mead', options={'maxiter': 300, 'xatol': 0.01, 'fatol': 1e-5})
print('final', round(-r.fun, 4), np.round(r.x, 4), f'{time.time()-t:.0f}s')
json.dump(list(map(float, r.x)), open('/home/claude/salsicha/render/camera.json', 'w'))
