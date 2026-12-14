import ctypes, numpy as np, math
lib = ctypes.CDLL('/home/claude/salsicha/render/librender.so')
fp = ctypes.POINTER(ctypes.c_float); ip = ctypes.POINTER(ctypes.c_int); dp = ctypes.POINTER(ctypes.c_double)
lib.normais.argtypes = [fp, ctypes.c_int, ip, ctypes.c_int, fp]
lib.render.argtypes = [fp, ctypes.c_int, ip, ctypes.c_int, fp, dp, ctypes.c_int, ctypes.c_int, fp, fp]
ESC = 2.48696814
V = np.fromfile('/home/claude/salsicha/render/verts.bin', np.float32).reshape(-1, 3) * ESC
T = np.ascontiguousarray(np.fromfile('/home/claude/salsicha/render/tris.bin', np.int32).reshape(-1, 3))
mn, mx = V.min(0), V.max(0)
CENTRO = np.array([(mn[0]+mx[0])/2, (mn[1]+mx[1])/2, (mn[2]+mx[2])/2], np.float32)
V = np.ascontiguousarray(V - np.array([CENTRO[0], CENTRO[1], mn[2]], np.float32))  # chão em z=0
ALTURA = float(mx[2]-mn[2])
N = np.zeros_like(V)
lib.normais(V.ctypes.data_as(fp), len(V), T.ctypes.data_as(ip), len(T), N.ctypes.data_as(fp))

def camera(az, el, roll, dist, F, cx, cy, alvo_z=None):
    """az/el em graus; câmera numa esfera em volta do centro da peça."""
    alvo = np.array([0.0, 0.0, ALTURA/2 if alvo_z is None else alvo_z])
    a, e = math.radians(az), math.radians(el)
    C = alvo + dist*np.array([math.cos(e)*math.cos(a), math.cos(e)*math.sin(a), math.sin(e)])
    f = alvo - C; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 0, 1.0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    rr = math.radians(roll)
    r, u = r*math.cos(rr) + u*math.sin(rr), -r*math.sin(rr) + u*math.cos(rr)
    return np.concatenate([C, r, u, f, [F, cx, cy]]).astype(np.float64)

def render(cam, W, H, normais=False):
    z = np.empty((H, W), np.float32)
    n = np.zeros((H, W, 3), np.float32) if normais else None
    lib.render(V.ctypes.data_as(fp), len(V), T.ctypes.data_as(ip), len(T), N.ctypes.data_as(fp),
               np.ascontiguousarray(cam).ctypes.data_as(dp), W, H, z.ctypes.data_as(fp),
               n.ctypes.data_as(fp) if normais else None)
    return z, n
