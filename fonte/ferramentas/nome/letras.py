"""Letras da prévia do nome: as mesmas do desenho das peças, só com o que cabe num nome.

Uso: python3 letras.py Lora-Variable.ttf Poppins-Bold.ttf   grava fonte/fontes/letra-cruz.woff2 e letra-placa.woff2
As duas são livres (SIL Open Font License). Por causa do nome reservado "Lora", o arquivo reduzido leva outro nome.
"""
import sys, os.path as p
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
SAI = p.join(p.dirname(p.abspath(__file__)), '..', '..', 'fontes')
TEXTO = "ABCDEFGHIJKLMNOPQRSTUVWXYZÀÁÂÃÇÉÊÍÓÔÕÚÜ0123456789 &.'-"

def reduz(fonte, arquivo, nome):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = []; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    s = subset.Subsetter(o); s.populate(text=TEXTO); s.subset(fonte)
    for r in list(fonte['name'].names):
        if r.nameID in (1, 4): fonte['name'].setName(nome, r.nameID, r.platformID, r.platEncID, r.langID)
        if r.nameID in (3, 6): fonte['name'].setName(nome.replace(' ', ''), r.nameID, r.platformID, r.platEncID, r.langID)
    subset.save_font(fonte, p.join(SAI, arquivo), o); print(arquivo, p.getsize(p.join(SAI, arquivo)), 'bytes')

if __name__ == '__main__':
    lora = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 600}); lora.save('/tmp/Lora-600.ttf')
    reduz(lora, 'letra-cruz.woff2', 'Letra da Cruz'); reduz(TTFont(sys.argv[2]), 'letra-placa.woff2', 'Letra da Plaquinha')
