"""Poe as artes do Instagram por alguns minutos em lillaem3d.com.br/insta-tmp/, para um navegador
que nao anexa arquivo conseguir publicar. Rode depois do build.py e tire assim que publicar.

  python3 fonte/ferramentas/artes_temporarias.py ligar
  python3 fonte/ferramentas/artes_temporarias.py desligar

Nomes: pNN-I.jpg e a imagem I do post NN; rN-capa.jpg e a capa do reel; rN-video.jpg e o video MP4
do reel com nome .jpg, porque a ponte so aceita .jpg (quem recebe cria o arquivo como video/mp4)."""
import shutil, sys
from pathlib import Path
RAIZ=Path(__file__).resolve().parents[2]; T=RAIZ/'site/insta-tmp'; H=RAIZ/'site/_headers'; P=RAIZ/'fonte/instagram/pronto'
REGRA='\n/insta-tmp/*\n  Access-Control-Allow-Origin: *\n  Cross-Origin-Resource-Policy: cross-origin\n  X-Robots-Tag: noindex\n'
def desligar():
    shutil.rmtree(T,ignore_errors=True); H.write_text(H.read_text().replace(REGRA,''))
def ligar():
    desligar(); T.mkdir(parents=True)
    for d in sorted((P/'feed').iterdir()):
        for f in sorted(d.glob('*.jpg')): shutil.copy(f,T/f'p{d.name.split("-")[0]}-{f.name}')
    for n,r in enumerate(('projeto-a-peca','pecas-com-preco','outra-cor'),1):
        shutil.copy(P/f'reels/{r}.mp4',T/f'r{n}-video.jpg'); shutil.copy(P/f'reels/capa-{r}.jpg',T/f'r{n}-capa.jpg')
    H.write_text(H.read_text()+REGRA); print(len(list(T.iterdir())),'arquivos no ar depois do push')
{'ligar':ligar,'desligar':desligar}[sys.argv[1]]()
