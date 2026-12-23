#!/usr/bin/env python3
"""Transforma o nome que o cliente escreveu em /brindes/ em arquivo para imprimir em duas cores.

Uso:  python3 chaveiro_stl.py "Maria"             (vários: "Maria" "João" "Ana")
Precisa de: pip install uharfbuzz fonttools brotli shapely mapbox_earcut trimesh numpy
Saem dois STL por nome, em milímetros: <nome>-base.stl (3 mm) e <nome>-letras.stl (2 mm em cima da base).
Abra os dois juntos como um objeto só, com duas partes, e escolha a cor de cada uma. As medidas são as
mesmas do desenho do site (fonte/js/chaveiro.js). O furo é de 4,8 mm, para a argola.
"""
import argparse
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import trimesh
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from shapely import affinity
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

FONTE = Path(__file__).resolve().parents[2] / "fontes" / "fraunces-latin-600.woff2"
ALT, BASE, LETRA, CORPO, LARGURA_NOME = 20, 3.0, 2.0, 20 * .64, 50


def abrir_fonte():
    import io
    f = TTFont(FONTE)
    f.flavor = None
    b = io.BytesIO()
    f.save(b)
    face = hb.Face(b.getvalue())
    return hb.Font(face), face.upem


def contornos(fonte, gid):
    """Os contornos de uma letra, com as curvas divididas em pedacinhos retos."""
    laços, atual = [], []

    def curva(pts):
        p0 = np.array(atual[-1])
        p = [p0] + [np.array(q) for q in pts]
        for t in np.linspace(0, 1, 13)[1:]:
            q = p
            while len(q) > 1:
                q = [a + (b - a) * t for a, b in zip(q, q[1:])]
            atual.append(tuple(q[0]))

    d = hb.DrawFuncs()
    d.set_move_to_func(lambda x, y, _: (laços.append(list(atual)) if atual else None, atual.clear(), atual.append((x, y))))
    d.set_line_to_func(lambda x, y, _: atual.append((x, y)))
    d.set_quadratic_to_func(lambda a, b, x, y, _: curva([(a, b), (x, y)]))
    d.set_cubic_to_func(lambda a, b, c, e, x, y, _: curva([(a, b), (c, e), (x, y)]))
    d.set_close_path_func(lambda _: None)
    fonte.draw_glyph(gid, d, None)
    if atual:
        laços.append(list(atual))
    return [l for l in laços if len(l) > 2]


def desenho_do_nome(texto):
    """O nome como área fechada, em unidades da fonte, e a largura dele."""
    fonte, upem = abrir_fonte()
    buf = hb.Buffer()
    buf.add_str(texto)
    buf.guess_segment_properties()
    hb.shape(fonte, buf)
    x, partes = 0, []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        if info.codepoint == 0:
            sys.exit(f'A letra "{texto[info.cluster]}" não existe na fonte do site.')
        cheio = None
        for laço in sorted((Polygon(l).buffer(0) for l in contornos(fonte, info.codepoint)), key=lambda p: -p.area):
            cheio = laço if cheio is None else cheio.symmetric_difference(laço) if cheio.contains(laço.representative_point()) else cheio.union(laço)
        if cheio is not None:
            partes.append(affinity.translate(cheio, x + pos.x_offset, pos.y_offset))
        x += pos.x_advance
    return unary_union(partes), x, upem


def extrudar(area, altura, z):
    pedacos = list(area.geoms) if hasattr(area, "geoms") else [area]
    m = trimesh.util.concatenate([trimesh.creation.extrude_polygon(p, altura) for p in pedacos if p.area > .01])
    m.apply_translation([0, 0, z])
    return m


def chaveiro(texto):
    texto = re.sub(r"\s+", " ", texto).strip()
    if not 0 < len(texto) <= 16:
        sys.exit("O nome precisa ter de 1 a 16 letras, como no site.")
    area, avanco, upem = desenho_do_nome(texto)
    cheia = avanco / upem * CORPO
    corpo = CORPO * min(1, LARGURA_NOME / cheia)
    larg_nome = min(LARGURA_NOME, cheia)
    larg = max(32, larg_nome + 17.5)
    e = corpo / upem
    area = affinity.scale(area, e, e, origin=(0, 0))
    area = affinity.translate(area, -larg / 2 + 11 + (larg - 17.5 - larg_nome) / 2, -corpo * .335)
    placa = box(-larg / 2 + 4.6, -ALT / 2 + 4.6, larg / 2 - 4.6, ALT / 2 - 4.6).buffer(4.6, quad_segs=24)
    placa = placa.difference(Point(-larg / 2 + 5.6, 0).buffer(2.4, quad_segs=24))
    fora = area.difference(placa).area
    return extrudar(placa, BASE, 0), extrudar(area.intersection(placa), LETRA, BASE), larg, fora


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Gera os STL do chaveiro com nome.")
    ap.add_argument("nomes", nargs="+")
    ap.add_argument("-p", "--pasta", default=".")
    a = ap.parse_args()
    for nome in a.nomes:
        base, letras, larg, fora = chaveiro(nome)
        arq = re.sub(r"[^a-z0-9]+", "-", "".join(c for c in unicodedata.normalize("NFD", nome.lower()) if not unicodedata.combining(c))).strip("-") or "chaveiro"
        for parte, malha in (("base", base), ("letras", letras)):
            if not malha.is_watertight:
                sys.exit(f"A parte {parte} de {nome} não fechou. Não imprima.")
            malha.export(Path(a.pasta) / f"{arq}-{parte}.stl")
        g = [m.volume / 1000 * 1.24 for m in (base, letras)]
        print(f"{nome}: {larg:.0f} x {ALT} x {BASE + LETRA:.0f} mm, base {g[0]:.1f} g e letras {g[1]:.1f} g" + (", ATENÇÃO: letra saindo da placa" if fora > .05 else ""))
