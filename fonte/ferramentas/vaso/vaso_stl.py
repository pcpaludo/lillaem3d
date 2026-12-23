#!/usr/bin/env python3
"""Transforma o vaso que o cliente montou no site em arquivo para imprimir.

Uso:  python3 vaso_stl.py 5-90-50-55-20            (o código que vem no link do pedido)
      python3 vaso_stl.py "https://lillaem3d.com.br/vaso/#5-90-50-55-20-lilas"
Sai um STL em milímetros, fechado, com parede e fundo prontos. Imprimir com a base na mesa,
perfil de 0,20 mm, sem suporte e com o fundo que já vem no modelo.
"""
import argparse
import re
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from forma import LIMITES, contorno, inclinacao  # noqa: E402

PAREDE, FUNDO = 1.26, 1.0  # mm


def ler_codigo(texto):
    m = re.search(r"(?:^|[#=/])(\d+)-(\d+)-(\d+)-(\d+)-(\d+)(?:-([a-z-]+))?$", texto.strip())
    if not m:
        sys.exit("Código não reconhecido. Exemplo: 5-90-50-55-20-lilas")
    valores = dict(zip(LIMITES, map(int, m.groups()[:5])))
    for k, (a, b) in LIMITES.items():
        if not a <= valores[k] <= b:
            sys.exit(f"{k} fora do limite ({a} a {b}): {valores[k]}")
    return valores, m.group(6)


def malha(f, parede=PAREDE, fundo=FUNDO, por_petala=48, passo=0.8):
    """Vértices (mm) e triângulos de um vaso oco e fechado."""
    forma = (f["petalas"], f["torcao"], f["barriga"], f["boca"], f["altura"])
    H, N = f["altura"] * 10, f["petalas"] * por_petala
    fora = np.linspace(0, 1, int(np.ceil(H / passo)) + 1)
    dentro = fundo / H + (1 - fundo / H) * np.linspace(0, 1, len(fora))
    aneis = [np.c_[contorno(v, *forma, por_petala) * 10, np.full(N, v * H)] for v in fora]
    aneis += [np.c_[contorno(v, *forma, por_petala, parede / 10) * 10, np.full(N, v * H)] for v in dentro[::-1]]
    pts = np.concatenate(aneis + [np.array([[0, 0, 0], [0, 0, fundo]])])
    i = np.arange(N)
    j = (i + 1) % N
    tri = []
    for k in range(len(aneis) - 1):  # por fora subindo, a borda, por dentro descendo
        a, b = k * N, (k + 1) * N
        tri += [np.c_[a + i, a + j, b + j], np.c_[a + i, b + j, b + i]]
    u, c0, c1 = (len(aneis) - 1) * N, len(pts) - 2, len(pts) - 1
    tri += [np.c_[np.full(N, c0), j, i], np.c_[np.full(N, c1), u + i, u + j]]
    # Na tela o eixo de profundidade aponta para quem olha; na impressora, para longe. Sem virar,
    # o vaso sairia espelhado, torcendo para o lado contrário do que o cliente viu.
    pts[:, 1] *= -1
    return pts, np.concatenate(tri)[:, ::-1]


def salvar_stl(caminho, pts, tri):
    t = pts[tri].astype("<f4")
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    r = np.zeros(len(t), dtype=[("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")])
    r["n"], r["v"] = n, t
    with open(caminho, "wb") as s:
        s.write(b"Vaso da Lilla em 3D".ljust(80, b" "))
        s.write(np.uint32(len(t)).tobytes())
        s.write(r.tobytes())


def volume(pts, tri):
    t = pts[tri]
    return float(np.einsum("ij,ij->i", t[:, 0], np.cross(t[:, 1], t[:, 2])).sum() / 6)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Gera o STL do vaso montado no site.")
    ap.add_argument("codigo", help="código ou link do pedido")
    ap.add_argument("-o", "--saida", help="arquivo STL (padrão: vaso-<código>.stl)")
    ap.add_argument("--parede", type=float, default=PAREDE, help="espessura da parede em mm")
    a = ap.parse_args()
    f, cor = ler_codigo(a.codigo)
    pts, tri = malha(f, a.parede)
    nome = a.saida or "vaso-" + "-".join(str(v) for v in f.values()) + ".stl"
    salvar_stl(nome, pts, tri)
    ang, _ = inclinacao(*f.values())
    larg = np.ptp(pts[:, :2], axis=0).max() / 10
    if volume(pts, tri) <= 0:
        sys.exit("O modelo saiu do avesso. Não imprima.")
    print(f"{nome}: {f['altura']} cm de altura, {larg:.1f} cm de largura, cor {cor or 'a combinar'}")
    print(f"Plástico no modelo: {volume(pts, tri) / 1000 * 1.24:.0f} g. Inclinação maior: {ang:.0f} graus (sem suporte até 55).")
