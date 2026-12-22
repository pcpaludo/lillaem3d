"""Reel: a mesma peca em outras cores. Uma cor imprime por cima da outra, no ritmo da trilha.

  python3 reel_cores.py             faz o video com som e a capa em fonte/instagram/pronto/reels/
  python3 reel_cores.py 0.3 2 9.5   so mostra esses instantes, em .cache/reels/v3.jpg"""
from base import *
sys.path.insert(0,RAIZ+'/fonte/ferramentas/estudio')
import tons as T
from reels import *
from cores_arte import ORD,H as HEX,arte
from som import faz
arte()
CW,CH=1134,1322; BT=60/104; PASSO=2*BT; INI=2*BT; IMPR=1.5*BT
f,m=T.pega('escultura'); s=T.luz_da_peca(f,m,'preta'); h,w=m.shape; e=min(.865*CH/h,.88*CW/w); nh,nw=int(h*e),int(w*e)
p=cv2.resize(s,(nw,nh),interpolation=cv2.INTER_AREA); a=cv2.resize(m,(nw,nh),interpolation=cv2.INTER_AREA).clip(0,1); x0=(CW-nw)//2; y1=int(.925*CH); y0=y1-nh
SS=np.zeros((CH,CW),np.float32); A=np.zeros((CH,CW),np.float32); SS[y0:y1,x0:x0+nw]=p; A[y0:y1,x0:x0+nw]=a
CHAO=T.papel(CW,CH,T.CHAO,.74,(.30,.10),forca=.75,parede=T.PAREDE)*T.sombra(A,y1,16,prof=.06,zen=40,forca=.42,contato=.6)[...,None]
def cor(h): return (T.lin2srgb(T.pinta(SS,h)*A[...,None]+CHAO*(1-A[...,None])).clip(0,1)*255+.5).astype(np.uint8)[...,::-1].copy()
IM=[cor(HEX[n]['hex']) for n in ORD]
class Troca(Cena):
    def __init__(s,de,para):
        s.vaz,s.img,s.a=de,para,(A*255).astype(np.uint8); s.toda=False; s.bico=(0x33,0x1A,0x4E)
        ys=np.where(s.a.max(1)>120)[0]; s.y0,s.y1=ys.min()-6,ys.max()+34; s.h,s.w=s.a.shape
        s.ext=np.zeros((s.h,2),np.float32); u=None
        for y in range(s.h-1,-1,-1):
            xs=np.where(s.a[y]>120)[0]
            if len(xs): u=(xs.min(),xs.max())
            s.ext[y]=u if u else (s.w*.35,s.w*.65)
        for c in (0,1): s.ext[:,c]=cv2.GaussianBlur(s.ext[:,c:c+1],(1,61),16)[:,0]
CEN=[Troca(IM[i],IM[i+1]) for i in range(len(ORD)-1)]; ET=[le(f'etq/cor-{i}.jpg') for i in range(len(ORD))]
CARTAO,FIM=le('etq/cor-cartao.jpg'),le('etq/cor-fim.jpg'); T_FIM=INI+PASSO*len(CEN); DUR=12.0
def reel3(t):
    b=np.full((H,W,3),CREME,np.uint8); z=1+.05*suave(t/T_FIM); i=int((t-INI)/PASSO) if t>=INI else -1
    if t>=T_FIM+.5: cola(b,moldura(CARTAO),FIM,0); return b
    if i<0: n=CEN[0].quadro(0,z,t); et=ET[0]
    elif i>=len(CEN): n=CEN[-1].quadro(1,z,t); et=ET[-1]
    else:
        u=t-INI-i*PASSO; n=CEN[i].quadro(u/IMPR,z,t); et=troca(ET[i],ET[i+1],u/.34)
    dx=-int(round(W*cub((t-T_FIM)/.5))); cola(b,moldura(n),et,dx)
    if dx<0: cola(b,moldura(CARTAO),FIM,W+dx)
    return b
def capa():
    """a peca em faixas, uma cor em cada"""
    F=['Roxo','Lilás','Rosa','Vermelho','Laranja','Amarelo']; g=cor(HEX[F[0]]['hex']); L=nw/len(F); inc=.16
    for k,n in enumerate(F[1:],1):
        M=np.zeros((CH,CW),np.uint8); xt=x0+L*k; cv2.fillPoly(M,[np.array([[int((xt+inc*(y1-y0)/2)*16),y0*16],[CW*16,y0*16],[CW*16,y1*16],[int((xt-inc*(y1-y0)/2)*16),y1*16]],np.int32)],255,cv2.LINE_AA,4)
        M=cv2.merge([M]*3); g=cv2.add(cv2.multiply(cor(HEX[n]['hex']),M,scale=1/255),cv2.multiply(g,255-M,scale=1/255))
    b=np.full((H,W,3),CREME,np.uint8); cola(b,moldura(cv2.warpAffine(g,np.float32([[NW/CW,0,0],[0,NW/CW,0]]),(NW,NH),flags=cv2.INTER_AREA)),le('etq/cor-capa.jpg'),0); b=np.roll(b,60,0); b[:60]=CREME
    cv2.imwrite(PRONTO+'capa-outra-cor.jpg',b,[cv2.IMWRITE_JPEG_QUALITY,93])
if __name__=='__main__':
    if len(sys.argv)>1:
        ims=[cv2.resize(reel3(float(t)),(432,768),interpolation=cv2.INTER_AREA) for t in sys.argv[1:]]; cv2.imwrite(R+'v3.jpg',np.hstack(ims),[cv2.IMWRITE_JPEG_QUALITY,90]); sys.exit()
    capa(); faz(DUR,[(INI+i*PASSO,INI+i*PASSO+IMPR) for i in range(len(CEN))],[INI+i*PASSO+IMPR for i in range(len(CEN))]+[T_FIM+.45],R+'som3.wav')
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',R+'som3.wav','-map','0:v','-map','1:a','-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','160k','-movflags','+faststart',R+'outra-cor.tmp.mp4'],stdin=subprocess.PIPE)
    for i in range(int(DUR*FPS)): p.stdin.write(reel3(i/FPS).tobytes())
    p.stdin.close(); assert p.wait()==0; os.replace(R+'outra-cor.tmp.mp4',PRONTO+'outra-cor.mp4'); print('pronto: outra-cor.mp4')
