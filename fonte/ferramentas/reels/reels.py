"""Reels da estante: a peca se imprime dentro do vao e a camera anda para o proximo."""
import cv2, numpy as np, subprocess
from base import *
R=TMP; W,H,FPS=1080,1920,30; NX,NY,NW,NH=34,200,1012,1180; LY=NY+NH
CREME=np.array((0xEE,0xF4,0xFB),np.uint8)  # BGR
le=lambda p,f=1: cv2.imread(R+p,f)
def suave(p): p=min(1,max(0,p)); return p*p*(3-2*p)
def cub(p): p=min(1,max(0,p)); return 4*p**3 if p<.5 else 1-(-2*p+2)**3/2
# mascara do vao: cantos arredondados e sombra interna
def vao():
    m=np.zeros((NH*2,NW*2),np.uint8); r=40; cv2.rectangle(m,(r,0),(NW*2-r-1,NH*2-1),255,-1); cv2.rectangle(m,(0,r),(NW*2-1,NH*2-r-1),255,-1)
    for x in (r,NW*2-r-1):
        for y in (r,NH*2-r-1): cv2.circle(m,(x,y),r,255,-1,cv2.LINE_AA)
    m=cv2.resize(m,(NW,NH),interpolation=cv2.INTER_AREA)
    yy=np.arange(NH,dtype=np.float32)[:,None]; xx=np.arange(NW,dtype=np.float32)[None]
    s=1-.40*np.exp(-(yy/26)**1.3)-.26*np.exp(-(xx/20)**1.3)-.18*np.exp(-((NW-1-xx)/16)**1.3)
    cor=np.array((35,14,50),np.float32)/255; k=np.clip(1-s,0,.6)[...,None]
    return m,k*cor*255,(1-k)
MASK,SOM_A,SOM_M=vao(); MASK3=cv2.merge([MASK]*3)
SOM_M8=(np.repeat(SOM_M,3,2)*255).astype(np.uint8); SOM_A8=np.repeat(SOM_A[...,:1],3,2) if SOM_A.shape[2]==1 else SOM_A
SOM_A8=SOM_A8.clip(0,255).astype(np.uint8); FUNDO=np.full((NH,NW,3),CREME,np.uint8)
def moldura(n):
    n=cv2.add(cv2.multiply(n,SOM_M8,scale=1/255),SOM_A8)
    return cv2.add(cv2.multiply(n,MASK3,scale=1/255),cv2.multiply(FUNDO,255-MASK3,scale=1/255))
class Cena:
    def __init__(s,n,bico=(0x33,0x1A,0x4E),linha_toda=False):
        s.img,s.vaz,a=le(f'cenas/{n}.png'),le(f'cenas/{n}-v.png'),le(f'cenas/{n}-a.png',0); s.a=a; s.toda=linha_toda; s.bico=bico
        ys=np.where(a.max(1)>120)[0]; s.y0,s.y1=ys.min()-6,ys.max()+34; h,w=a.shape; s.h,s.w=h,w
        s.ext=np.zeros((h,2),np.float32); u=None
        for y in range(h-1,-1,-1):
            xs=np.where(a[y]>120)[0]
            if len(xs): u=(xs.min(),xs.max())
            s.ext[y]=u if u else (w*.35,w*.65)
        for c in (0,1): s.ext[:,c]=cv2.GaussianBlur(s.ext[:,c:c+1],(1,61),16)[:,0]
    def quadro(s,p,z,t):
        if p<=0: q=s.vaz.copy()
        elif p>=1: q=s.img.copy()
        else:
            N=96; y=int(round(s.y1-(s.y1-s.y0)*(np.floor(p*N)/N)))
            q=s.vaz.copy(); h=s.h-y
            if s.toda: q[y:]=s.img[y:]
            else:
                w=cv2.max(s.a[y:],np.repeat((np.clip(np.arange(h)/130,0,1)*255).astype(np.uint8)[:,None],s.w,1)); w=cv2.merge([w]*3)
                q[y:]=cv2.add(cv2.multiply(s.img[y:],w,scale=1/255),cv2.multiply(s.vaz[y:],255-w,scale=1/255))
            xl,xr=s.ext[min(s.h-1,max(0,y))]; f=(t*3.1)%2; f=f if f<1 else 2-f; x=xl+(xr-xl)*f
            a,b=(0,s.w) if s.toda else (int(max(0,xl-46)),int(min(s.w,xr+46)))
            g=np.zeros((120,b-a),np.float32); g[59:62]=1; cx=np.arange(a,b,dtype=np.float32)
            env=np.ones_like(cx) if s.toda else np.clip(np.minimum(cx-a,b-cx)/46,0,1)
            g=np.maximum(cv2.GaussianBlur(g,(0,0),9)*4.2,g)*env[None]; g+=cv2.GaussianBlur((np.abs(cx-x)<16).astype(np.float32)[None]*((np.abs(np.arange(120)-60)<8).astype(np.float32)[:,None]),(0,0),13)*2.2
            ya,yb=max(0,y-60),min(s.h,y+60); g=np.clip(g[ya-(y-60):yb-(y-60)],0,1)[...,None]; r=q[ya:yb,a:b].astype(np.float32); q[ya:yb,a:b]=(r+(255-r)*g*.92).astype(np.uint8)
            S=16; P=lambda L: np.array([[int((x+dx)*S),int((y+dy)*S)] for dx,dy in L],np.int32)
            cv2.fillPoly(q,[P([(-9,-3),(9,-3),(34,-40),(34,-108),(-34,-108),(-34,-40)])],[int(c) for c in s.bico],cv2.LINE_AA,4)
            luz=[min(255,int(c)+46) for c in s.bico]; cv2.fillPoly(q,[P([(-34,-108),(-16,-108),(-16,-40),(-5,-3),(-9,-3),(-34,-40)])],luz,cv2.LINE_AA,4)
            cv2.fillPoly(q,[P([(-42,-124),(42,-124),(42,-104),(-42,-104)])],luz,cv2.LINE_AA,4)
        e=NW/s.w*z; M=np.float32([[e,0,NW/2-e*s.w/2],[0,e,NH*.56-e*s.h*.56]])
        return cv2.warpAffine(q,M,(NW,NH),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def cola(base,n,etq,dx):
    """poe vao + etiqueta deslocados dx pixels"""
    bl=np.full((NH+226,W,3),CREME,np.uint8); bl[:NH,NX:NX+NW]=n; bl[NH:]=etq
    a,b=max(0,dx),min(W,W+dx)
    if b>a: base[NY:NY+NH+226,a:b]=bl[:,a-dx:b-dx]
def troca(e0,e1,p):
    """etiqueta nova sobe por cima da antiga"""
    p=cub(p)
    if p<=0: return e0
    if p>=1: return e1
    o=np.full_like(e0,CREME); d=int(70*p); q=max(0,1-p*2.2); o[:226-d]=cv2.addWeighted(e0[d:],q,o[:226-d],1-q,0)
    d2=int(70*(1-p)); q=max(0,p*2.2-1.2) if p<1 else 1; n=np.full_like(e0,CREME); n[d2:]=e1[:226-d2]; return cv2.addWeighted(n,q,o,1-q,0)
def saida(nome):
    return subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','17','-preset','medium','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',R+nome+'.tmp.mp4'],stdin=subprocess.PIPE)
E={n[:-4]:le('etq/'+n) for n in os.listdir(R+'etq')}
def reel1(t):
    b=np.full((H,W,3),CREME,np.uint8); z=1+.045*suave(t/7.2)
    if t<7.3:
        p=(t-2.0)/2.7; n=moldura(D.quadro(suave(p)*.35+p*.65 if 0<p<1 else p,z,t))
        e=troca(E['a1'],E['a2'],(t-1.75)/.45) if t<3.2 else troca(E['a2'],E['a3'],(t-4.55)/.45)
        dx=-int(round(W*cub((t-6.75)/.55)))
        cola(b,n,e,dx)
        if dx<0: cola(b,moldura(E['vazio']),E['ideia'],W+dx)
    else: cola(b,moldura(E['vazio']),E['ideia'],0)
    return b
ORD=('presepio','aparecida','jesus-sentado','organizador-controles-tv','cruz-espinhos'); PASSO=2.35
def reel2(t):
    b=np.full((H,W,3),CREME,np.uint8); i=int(t/PASSO); u=t-i*PASSO
    def cena(i,u):
        if i>=len(ORD): return moldura(E['vazio']),E['ideia']
        c=S[ORD[i]]; p=(u-.12)/1.15; return moldura(c.quadro(p,1+.03*suave((u+.4)/2.8),u+i)),E[ORD[i]]
    if i>=len(ORD): cola(b,*cena(i,0),0); return b
    dx=-int(round(W*cub((u-(PASSO-.45))/.45)))
    cola(b,*cena(i,u),dx)
    if dx<0: cola(b,*cena(i+1,u-PASSO),W+dx)
    return b
if __name__=='__main__':
    q=sys.argv[1]; dur={'1':10.2,'2':PASSO*5+2.9}[q]
    if q=='1': D=Cena('salsicha',linha_toda=True); f=reel1; nome='projeto-a-peca'
    else:
        S={n:Cena(n,bico=(0xEE,0xF4,0xFB) if n in('aparecida','cruz-espinhos','organizador-controles-tv') else (0x33,0x1A,0x4E)) for n in ORD}; f=reel2; nome='pecas-com-preco'
    if len(sys.argv)>2:
        ts=[float(x) for x in sys.argv[2:]]; ims=[cv2.resize(f(t),(432,768),interpolation=cv2.INTER_AREA) for t in ts]
        cv2.imwrite(R+f'v{q}.jpg',np.hstack(ims),[cv2.IMWRITE_JPEG_QUALITY,90]); print(len(ims)); sys.exit()
    p=saida(nome); n=int(dur*FPS)
    for i in range(n): p.stdin.write(f(i/FPS).tobytes())
    p.stdin.close(); assert p.wait()==0; os.replace(R+nome+'.tmp.mp4',R+nome+'-mudo.mp4'); print(nome,n)
