"""A forma do vaso da Lilla, em centímetros. É a mesma conta de fonte/js/vaso-forma.js e do GLSL em fonte/js/vaso.js.

O corte do vaso é uma flor de pétalas redondas, como a da marca: cada pétala é um arco de
círculo de verdade, então a parede tem a mesma espessura em volta toda.
"""
import numpy as np

LIMITES = {"petalas": (3, 9), "torcao": (0, 180), "barriga": (0, 100), "boca": (0, 100), "altura": (10, 25)}


def _curva(p0, m0, p1, m1, t):
    """Curva de Hermite entre dois pontos."""
    return (((2 * t - 3) * t * t + 1) * p0 + ((t - 2) * t + 1) * t * m0 + (3 - 2 * t) * t * t * p1 + (t - 1) * t * t * m1)


def raio(v, barriga, boca, altura):
    """Raio da ponta das pétalas na altura v (0 embaixo, 1 em cima)."""
    b, m, v = barriga / 100, boca / 100, np.asarray(v, float)
    r0 = 4.5 * (altura / 20) ** .85
    r1, r2 = r0 * (.96 + .80 * b), r0 * (.80 + .24 * b)
    r3 = r2 * (.98 + .70 * m)
    a, c = .40, .76
    return np.where(v < a, _curva(r0, 1.25 * (r1 - r0), r1, 0, v / a),
           np.where(v < c, _curva(r1, 0, r2, 0, (v - a) / (c - a)),
                           _curva(r2, 0, r3, 1.25 * (r3 - r2), (v - c) / (1 - c))))


def vinco(v, n):
    """Quanto o encontro das pétalas entra: raio do vinco dividido pelo raio da ponta."""
    alto = .56 + .0275 * n
    v = np.asarray(v, float)
    return 1 - (1 - alto) * (.62 + .38 * v * v * (3 - 2 * v))


def petala(v, n, barriga, boca, altura):
    """Distância do centro da pétala ao eixo e raio da pétala."""
    R, k, c = raio(v, barriga, boca, altura), vinco(v, n), np.cos(np.pi / n)
    d = (1 - k * k) / (2 * (1 - k * c))
    return R * d, R * (1 - d)


def contorno(v, n, torcao, barriga, boca, altura, por_petala=32, dentro=0.0):
    """Pontos (x, y) do corte na altura v. dentro: quanto a linha entra (espessura da parede)."""
    d, p = petala(v, n, barriga, boca, altura)
    p = p - dentro
    a = np.linspace(-np.pi / n, np.pi / n, por_petala, endpoint=False)
    r = d * np.cos(a) + np.sqrt(np.maximum(p * p - (d * np.sin(a)) ** 2, 0))
    ang = (a[None, :] + (np.arange(n) * 2 * np.pi / n)[:, None]).ravel() - np.radians(torcao) * v
    r = np.tile(r, n)
    return np.stack([r * np.cos(ang), r * np.sin(ang)], 1)


def inclinacao(n, torcao, barriga, boca, altura, por_petala=24, niveis=160):
    """Maior inclinação da parede em relação à vertical, em graus, e onde ela acontece."""
    pior, onde = 0, None
    e = 1e-3
    for v in np.linspace(.004, .996, niveis):
        a = contorno(v - e, n, torcao, barriga, boca, altura, por_petala)
        b = contorno(v + e, n, torcao, barriga, boca, altura, por_petala)
        m = contorno(v, n, torcao, barriga, boca, altura, por_petala)
        tg = np.roll(m, -1, 0) - np.roll(m, 1, 0)
        # no vinco há dois lados: usa a normal de cada pétala
        d, _ = petala(v, n, barriga, boca, altura)
        i = np.repeat(np.arange(n), por_petala)
        ax = i * 2 * np.pi / n - np.radians(torcao) * v
        cen = np.stack([d * np.cos(ax), d * np.sin(ax)], 1)
        nn = m - cen
        nn /= np.linalg.norm(nn, axis=1)[:, None]
        s = np.abs((nn * (b - a) / (2 * e)).sum(1)) / altura
        g = np.degrees(np.arctan(s.max()))
        if g > pior:
            pior, onde = g, (round(float(v), 2), int(s.argmax() % por_petala))
    return pior, onde
