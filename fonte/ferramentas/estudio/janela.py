"""Cena de mesa com luz de janela: a peca real recortada sobre mesa clara, parede quente e sombra para a direita.

Uso: python3 janela.py cruz   refaz as fotos da cruz florida em fonte/img (4:5 e o quadrado do vao)
Para outra peca: monta('nome-do-recorte', largura, altura, alt=.70, cx=.485, base=.90, hz=.45)
   alt: altura da peca no quadro; cx: centro; base: linha da base; hz: onde a mesa encontra a parede.
"""
from finais import *
P3=np.array([.299,.587,.114],np.float32)
def _r(h,w,s,seed): return cv2.GaussianBlur(np.random.default_rng(seed).normal(0,1,(h,w)).astype(np.float32),(0,0),s)
def luz(W,H,x0,y0,l,a,inc,n=(3,3),vao=.045,borra=22):
    G=np.zeros((H,W),np.float32); cw,ch=l/n[0],a/n[1]
    for i in range(n[0]):
        for j in range(n[1]):
            xa,xb=x0+i*cw+vao*l/2,x0+(i+1)*cw-vao*l/2; ya,yb=y0+j*ch+vao*l/2,y0+(j+1)*ch-vao*l/2
            q=np.array([[xa,ya+inc*(xa-x0)],[xb,ya+inc*(xb-x0)],[xb,yb+inc*(xb-x0)],[xa,yb+inc*(xa-x0)]],np.float32)*W; cv2.fillPoly(G,[np.round(q*16).astype(np.int32)],1.0,cv2.LINE_AA,4)
    return cv2.GaussianBlur(G,(0,0),borra*W/1600)
def mesa(W,H,hz=.45,parede=(212,188,164),tampo=(233,216,197)):
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); x,y=xx/W,yy/H; t=np.clip((y-hz)/.012+.5,0,1); t=t*t*(3-2*t)
    pw=srgb2lin(np.array(parede,np.float32)/255); pm=srgb2lin(np.array(tampo,np.float32)/255)
    lw=.80+.16*np.clip(1-np.hypot(x-.30,y-.10)/1.1,0,1)-.06*np.clip((y-hz+.10)/.10,0,1); lm=.84+.16*np.clip((y-hz)/(1-hz),0,1)-.10*np.clip(np.abs(x-.45)-.35,0,1)
    lw=lw+.34*luz(W,H,.30,-.10,.62,.52,.10,(3,3),borra=20); lm=lm+.16*luz(W,H,.10,hz+.03,1.0,.40,-.05,(3,2),borra=34)
    v=cv2.resize(_r(H//2,W//40,1.0,4),(W,H),interpolation=cv2.INTER_CUBIC); v2=cv2.resize(_r(H//10,W//90,1.0,5),(W,H),interpolation=cv2.INTER_CUBIC)
    lm=lm*(1+(.050*v+.045*v2)*(.35+.65*np.clip((y-hz)/(1-hz),0,1)))
    o=np.repeat(lw[...,None],3,2)*pw*(1-t[...,None])+np.repeat(lm[...,None],3,2)*pm*t[...,None]
    return (o*(1-.16*np.exp(-((y-hz)/.010)**2)[...,None])).astype(np.float32)
def monta(n,W=1600,H=1600,alt=.80,cx=.5,base=.90,hz=.45,dirx=.62,prof=.20,forca=.50):
    f,m=pega(n); h,w=m.shape; e=alt*H/h; nw,nh=round(w*e),round(h*e); it=cv2.INTER_AREA if e<1 else cv2.INTER_LANCZOS4
    f=nitido(cv2.resize(f,(nw,nh),interpolation=it).clip(0,1),1.1,.40); m=cv2.resize(m,(nw,nh),interpolation=it).clip(0,1)
    X=round(cx*W-nw/2); Y=round(base*H)-nh; F=np.zeros((H,W,3),np.float32); A=np.zeros((H,W),np.float32); xa,xb,ya,yb=max(0,X),min(W,X+nw),max(0,Y),min(H,Y+nh); F[ya:yb,xa:xb]=f[ya-Y:yb-Y,xa-X:xb-X]; A[ya:yb,xa:xb]=m[ya-Y:yb-Y,xa-X:xb-X]
    B=mesa(W,H,hz); b=base*H; k=alt*H; vy=b-prof*k*.62; yy=np.arange(H,dtype=np.float32)[:,None]
    pe=A.copy(); pe[:int(b-.30*k)]=0; acc=np.zeros((H,W),np.float32)
    for i in range(12):
        d=i/11; acc=np.maximum(acc,cv2.warpAffine(pe,np.float32([[1,0,d*.075*k*dirx*1.6],[0,1,-d*.012*k]]),(W,H)))
    S=cv2.GaussianBlur(acc,(0,0),7*W/1600)*.95; cr=A.copy(); cr[int(b-.27*k):]=0
    S=np.maximum(S,cv2.GaussianBlur(cv2.warpAffine(cr,np.float32([[1,-dirx,dirx*vy],[0,.30,vy-.30*vy]]),(W,H)),(0,0),15*W/1600)*.80)*np.clip((yy-hz*H)/(8*W/1600)+.5,0,1)
    ao=cv2.GaussianBlur(np.roll(pe,int(6*W/1600),0),(0,0),22*W/1600); fina=cv2.GaussianBlur(np.roll(A*(yy>b-.10*k),int(4*W/1600),0),(0,0),3.5*W/1600)
    B*=(1-forca*S)[...,None]*(1-.34*ao)[...,None]*(1-.45*fina)[...,None]
    PL=srgb2lin(F)*(1+.10*np.clip((yy-(b-.25*k))/(.25*k),0,1)[...,None]*np.array([1.0,.9,.78],np.float32))
    o=lin2srgb(PL*A[...,None]+B*(1-A[...,None])).clip(0,1); return ((o+_r(H,W,.7,9)[...,None]*.005).clip(0,1)*255+.5).astype(np.uint8)
def perto(n,W=1200,H=1500,x0=.13,y0=.09,larg=.72):
    f,m=pega(n); h,w=m.shape; e=W/(larg*w); M=np.float32([[e,0,-x0*w*e],[0,e,-y0*h*e]]); F=cv2.warpAffine(f,M,(W,H),flags=cv2.INTER_CUBIC).clip(0,1); A=cv2.warpAffine(m,M,(W,H),flags=cv2.INTER_LINEAR).clip(0,1)
    B=cv2.GaussianBlur(mesa(W,H,hz=1.6),(0,0),18); s=cv2.GaussianBlur(cv2.warpAffine(A,np.float32([[1,0,46],[0,1,34]]),(W,H)),(0,0),30); B=B*(1-.22*s)[...,None]
    return (lin2srgb(srgb2lin(nitido(F,1.2,.35).clip(0,1))*A[...,None]+B*(1-A[...,None])).clip(0,1)*255+.5).astype(np.uint8)
if __name__=='__main__' and 'cruz' in sys.argv[1:]:
    salva(monta('cruz-florida-frente',1200,1500,alt=.68,cx=.485,base=.885,hz=.47),IMG+'cruz-florida.jpg',90)
    salva(monta('cruz-florida-cima',1200,1500,alt=.70,cx=.485,base=.90,hz=.24),IMG+'cruz-florida-cima.jpg',90)
    salva(perto('cruz-florida-frente'),IMG+'cruz-florida-perto.jpg',90)
    salva(monta('cruz-florida-frente',800,800,alt=.84,cx=.485,base=.945,hz=.47),IMG+'nicho-cruz-florida.jpg',90)
