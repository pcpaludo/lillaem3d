"""Capa do reel "peças com preço": a Aparecida no meio da impressão, com a etiqueta do reel. Usa um quadro do próprio vídeo."""
import asyncio, subprocess
import cv2, numpy as np
from base import *
sys.path.insert(0,RAIZ+'/fonte/instagram')
import modelo; from modelo import etq, tira
from pathlib import Path
modelo.PRONTO=Path(TMP)
W,H,NY,NH=1080,1920,200,1180; T=2.35+.12+.90*1.15  # a imagem ja inteira, falta a cruz da coroa
asyncio.run(tira([('etq/precos-capa.png',etq('Cinco peças, cinco preços','De R$ 25 a R$ 40'))],1080,226,'body{height:226px;width:1080px}.etq{top:0}'))
subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{T:.3f}','-i',PRONTO+'pecas-com-preco.mp4','-frames:v','1','-vf','scale=in_color_matrix=bt709:in_range=tv:out_range=pc','-pix_fmt','bgr24',TMP+'quadro.png'],check=True)
q=cv2.imread(TMP+'quadro.png'); print('creme do video',q[60,60][::-1])
b=np.full((H,W,3),(0xEE,0xF4,0xFB),np.uint8); y=NY+60
b[y:y+NH]=q[NY:NY+NH]; b[y:y+NH,:30]=(0xEE,0xF4,0xFB); b[y:y+NH,-30:]=(0xEE,0xF4,0xFB)
b[y+NH:y+NH+226]=cv2.imread(TMP+'etq/precos-capa.png')
cv2.imwrite(PRONTO+'capa-pecas-com-preco.jpg',b,[cv2.IMWRITE_JPEG_QUALITY,93])
