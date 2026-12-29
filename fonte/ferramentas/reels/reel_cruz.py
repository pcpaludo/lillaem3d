"""Reel da cruz florida: filmagem de verdade em tela cheia, etiqueta com o texto e o vao da estante no fim.

Os quadros da filmagem (ja ampliados, 1152x2048) ficam fora do repositorio: passe a pasta em QUADROS.
Serve de modelo para outra peca filmada: troque os trechos, os textos e a foto do fim.
"""
import asyncio, io, json, subprocess, sys
import cv2, numpy as np
from base import *
sys.path.insert(0,RAIZ+'/fonte/instagram')
import modelo; from modelo import CSS, etq, foto
from PIL import Image
from playwright.async_api import async_playwright
import som
QUADROS=os.environ.get('QUADROS','/home/claude/est/video-cruz/up/')
W,H,FPS=1080,1920,30; BT=60/104          # um tempo da trilha
f_=lambda b:int(round(b*BT*FPS))
suave=lambda p:(lambda q:q*q*(3-2*q))(min(1,max(0,p)))
TEXTOS={'nome':('Você escolhe o nome','E ele já sai gravado no pé da cruz'),
        'sai':('Saindo da impressora','Primeiro a cruz, depois o pé')}
FIM=('Qual nome você colocaria?','Conte aqui nos comentários')
CAPA=('Cruz com o seu nome','14 cm, com flores brancas')
ROT="""html,body{background:transparent!important;width:1080px;height:1920px}
.rot{position:absolute;left:56px;top:232px;max-width:900px;padding:32px 46px 38px;border-radius:30px;background:#FBF4EE;color:#4E1A33;box-shadow:0 20px 54px rgba(40,10,28,.30)}
.rot h1{font:600 76px/1.03 F;letter-spacing:-.022em;text-wrap:balance}.rot p{margin-top:12px;font:500 40px/1.28 D;color:#634C58}"""
CARTAO="body{height:1920px}.vao{top:200px}.etq{top:1380px}"
CAPACSS="body{height:1920px}.vao{top:262px}.etq{top:1442px}"
async def artes():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await b.new_page(viewport={'width':W,'height':H})
        async def tira(html,css,arq,vazado=False):
            await pg.set_content(f'<style>{CSS}{css}</style>{html}'); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(120)
            Image.open(io.BytesIO(await pg.screenshot(omit_background=vazado))).save(arq)
        for k,(t,s) in TEXTOS.items(): await tira(f'<div class="rot"><h1>{t}</h1><p>{s}</p></div>',ROT,TMP+f'rot-{k}.png',True)
        v=f'<div class="vao"><img src="{foto("cruz-florida")}"></div>'
        await tira(v+etq(*FIM),CARTAO,TMP+'cruz-fim.png'); await tira(v+etq(*CAPA),CAPACSS,TMP+'cruz-capa.png')
        await b.close()
asyncio.run(artes())
ROTS={k:cv2.imread(TMP+f'rot-{k}.png',cv2.IMREAD_UNCHANGED).astype(np.float32) for k in TEXTOS}
FIMI=cv2.imread(TMP+'cruz-fim.png')
cache={}
def q(v,i):
    k=(v,i)
    if k not in cache:
        if len(cache)>6: cache.pop(next(iter(cache)))
        cache[k]=cv2.imread(QUADROS+f'{v}_{i:04d}.png').astype(np.float32)
    return cache[k]
R=json.load(open(os.environ.get('ROTEIRO',QUADROS+'../roteiro.json')))   # quadro da filmagem para cada quadro do reel
quadro=lambda cena,i: q(*R[cena][min(i,len(R[cena])-1)])
def corta(im,z=1.0,cx=.5,cy=.5):
    """recorte 9:16 com aproximacao z em volta de (cx,cy)"""
    h,w=im.shape[:2]; e=max(W/w,H/h)*z; x=np.clip(cx*w*e-W/2,0,w*e-W); y=np.clip(cy*h*e-H/2,0,h*e-H)
    return cv2.warpAffine(im,np.float32([[e,0,-x],[0,e,-y]]),(W,H),flags=cv2.INTER_AREA if e<.95 else cv2.INTER_CUBIC)
def cor(im):
    """um pouco mais de luz e calor, para casar com a foto do fim"""
    x=np.clip(im/255,0,1)**.92; x=x+.10*(x-.5)*x*(1-x)*4; x=x*np.array((.965,1.0,1.03),np.float32); return np.clip(x*255,0,255)
def rotulo(im,k,t,dur):
    a=min(suave(t/.26),suave((dur-t)/.18))
    if a<=0: return im
    d=int((1-suave(t/.30))*34); R=ROTS[k]; R=np.roll(R,d,0); m=R[...,3:]/255*a; return im*(1-m)+R[...,:3]*m
CENAS=[]
def cena(n,fn): CENAS.append((n,fn))
n1=f_(4); cena(n1,lambda i:rotulo(cor(corta(quadro('S1',i),1+.06*suave(i/(n1-1)),.515,.62)),'nome',i/FPS+.5,n1/FPS+.5))
n2=f_(6)-f_(4); cena(n2,lambda i:rotulo(cor(corta(quadro('A2',i),1.0,.5,.5)),'sai',i/FPS,99))
n3=f_(9)-f_(6); cena(n3,lambda i:rotulo(cor(corta(quadro('A1',i),1.13,.5,.36)),'sai',9,9+(n3-i)/FPS))
orb=lambda i: cor(corta(quadro('S3',i)))
n4=f_(16)-f_(9); cena(n4,orb)
def fim(i):
    t=i/FPS; z=1+.035*min(1,i/(n5-1)); im=FIMI.astype(np.float32).copy(); v=im[200:1380,34:1046]; h,w=v.shape[:2]
    e=z*1.0; g=cv2.warpAffine(v,np.float32([[e,0,w*.5*(1-e)],[0,e,h*.56*(1-e)]]),(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    r=20; m=np.zeros((h,w),np.uint8); cv2.rectangle(m,(r,0),(w-r-1,h-1),255,-1); cv2.rectangle(m,(0,r),(w-1,h-r-1),255,-1)
    for x in (r,w-r-1):
        for y in (r,h-r-1): cv2.circle(m,(x,y),r,255,-1,cv2.LINE_AA)
    m=(m/255.)[...,None]; im[200:1380,34:1046]=g*m+np.array((0xEE,0xF4,0xFB),np.float32)*(1-m); return im
n5=f_(22)-f_(16); cena(n5,fim)
N=sum(n for n,_ in CENAS); DUR=N/FPS
if __name__=='__main__':
    if 'amostra' in sys.argv:
        out=[]; acc=0
        for n,fn in CENAS:
            for i in (2,n//2,n-3): out.append(cv2.resize(fn(i).clip(0,255).astype(np.uint8),(270,480),interpolation=cv2.INTER_AREA))
        cv2.imwrite(TMP+'amostra-cruz.jpg',np.vstack([np.hstack(out[:8]),np.hstack(out[8:]+[np.zeros_like(out[0])]*(16-len(out)))]),[1,88]); print(DUR,'s',[n for n,_ in CENAS]); sys.exit()
    os.makedirs(PRONTO,exist_ok=True)
    som.faz(DUR,[(f_(4)/FPS,f_(9)/FPS)],[.12,f_(4)/FPS,f_(16)/FPS],TMP+'cruz.wav')
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',TMP+'cruz.wav','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','slow','-crf','18','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',PRONTO+'cruz-com-nome.mp4'],stdin=subprocess.PIPE)
    for n,fn in CENAS:
        for i in range(n): p.stdin.write(fn(i).clip(0,255).astype(np.uint8).tobytes())
    p.stdin.close(); p.wait(); Image.open(TMP+'cruz-capa.png').convert('RGB').save(PRONTO+'capa-cruz-com-nome.jpg',quality=94,subsampling=0); print('pronto',DUR)
