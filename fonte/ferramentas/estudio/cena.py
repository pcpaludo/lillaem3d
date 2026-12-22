"""Estudio Lilla: pecas reais recortadas sobre papel nas cores da marca, com sombra projetada."""
import cv2, numpy as np, sys, os, json
import os.path as _p
B=_p.dirname(_p.abspath(__file__))+'/'
CORES={ # RGB
 'lilas':(181,158,203),'lilas-claro':(214,199,226),'creme':(240,228,216),'vinho':(86,31,58),'uva':(122,92,150),'areia':(226,206,186),'bruma':(236,228,240),
}
def srgb2lin(x): return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def lin2srgb(x): x=np.clip(x,0,None); return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def carrega(n):
    c=cv2.imread(B+f'fonte/{n}.png')[...,::-1]; m=cv2.imread(B+f'mascara/{n}.png',0)
    return c, m.astype(np.float32)/255
def limpa_mascara(m,maior=True,encolhe=1.0,suave=.8,corte=(.12,.88)):
    m=np.clip((m-corte[0])/(corte[1]-corte[0]),0,1)
    if maior:
        b=(m>.5).astype(np.uint8); k,l,st,_=cv2.connectedComponentsWithStats(b)
        if k>2:
            i=1+np.argmax(st[1:,4]); lim=st[i,4]*.02
            keep=np.isin(l,[j for j in range(1,k) if st[j,4]>=lim]).astype(np.uint8)
            keep=cv2.dilate(keep,np.ones((9,9),np.uint8)); m=m*keep
    if encolhe>0:
        g=cv2.GaussianBlur(m,(0,0),encolhe); m=np.clip((g-.5)*2.2+.38,0,1)*(m>0.004)
    if suave>0: m=cv2.GaussianBlur(m,(0,0),suave)
    return m
def frente(c,m):
    from pymatting import estimate_foreground_ml
    return (estimate_foreground_ml(c.astype(np.float64)/255,m.astype(np.float64)).astype(np.float32)).clip(0,1)
def ruido(rgb,h=4):
    u=(rgb*255).astype(np.uint8)
    return cv2.fastNlMeansDenoisingColored(u,None,h,h+2,5,15).astype(np.float32)/255
def branco(rgb,m,alvo=(1.0,.985,.955),pct=(60,97),forca=1.0):
    """balanco: a media das partes claras vira um branco levemente quente"""
    L=rgb.mean(2); s=m>.95; a,b=np.percentile(L[s],pct); k=s&(L>=a)&(L<=b)
    med=np.array([np.median(rgb[...,i][k]) for i in range(3)]); g=med.mean()*np.array(alvo)/np.mean(alvo)/med
    return np.clip(rgb*(1+(g-1)*forca),0,1).astype(np.float32)
def niveis(rgb,m,lo=.5,hi=99.6,para=(.10,.965),gama=1.0,sat=1.0):
    L=rgb@np.array([.299,.587,.114],np.float32); s=m>.95; a,b=np.percentile(L[s],[lo,hi])
    N=np.clip((L-a)/(b-a),0,1.05)**gama*(para[1]-para[0])+para[0]
    r=(N/np.maximum(L,1e-3))[...,None]; out=rgb*r; g=out.mean(2,keepdims=True)
    return np.clip(g+(out-g)*sat,0,1).astype(np.float32)
def curva(rgb,m,pts=((2,.44),(50,.80),(98.5,.975)),sat=.6):
    """leva os percentis de luminancia da peca para os valores pedidos (curva suave monotona)"""
    L=rgb@np.array([.299,.587,.114],np.float32); s=m>.95
    xs=[0]+[float(np.percentile(L[s],p)) for p,_ in pts]+[1]; ys=[max(0,pts[0][1]-xs[1]*1.0)]+[v for _,v in pts]+[1]
    ys[0]=min(ys[0],pts[0][1]*.8)
    lut=np.interp(np.linspace(0,1,1024),xs,ys).astype(np.float32); lut=cv2.GaussianBlur(lut[None],(0,0),30,borderType=cv2.BORDER_REPLICATE)[0]
    N=lut[np.clip(L*1023,0,1023).astype(int)]; out=rgb*(N/np.maximum(L,1e-3))[...,None]; g=(out@np.array([.299,.587,.114],np.float32))[...,None]
    return np.clip(g+(out-g)*sat,0,1).astype(np.float32)
def local(rgb,m,raio=.02,k=.35):
    L=rgb.mean(2); s=max(3,raio*max(L.shape)); w=cv2.GaussianBlur(m,(0,0),s)+1e-3; b=cv2.GaussianBlur(L*m,(0,0),s)/w
    d=(L-b)*k; return np.clip(rgb+d[...,None],0,1).astype(np.float32)
def nitido(rgb,s=1.0,k=.5):
    return np.clip(rgb+(rgb-cv2.GaussianBlur(rgb,(0,0),s))*k,0,1)
def recorta(rgb,m,folga=4):
    ys,xs=np.where(m>.02); y0,y1,x0,x1=max(0,ys.min()-folga),ys.max()+folga+1,max(0,xs.min()-folga),xs.max()+folga+1
    return rgb[y0:y1,x0:x1],m[y0:y1,x0:x1]
def gira(rgb,m,graus):
    if not graus: return rgb,m
    h,w=m.shape; d=int(np.hypot(h,w))+4; M=cv2.getRotationMatrix2D((w/2,h/2),graus,1); M[0,2]+=(d-w)/2; M[1,2]+=(d-h)/2
    f=cv2.INTER_CUBIC; return recorta(cv2.warpAffine(rgb,M,(d,d),flags=f,borderMode=cv2.BORDER_REPLICATE).clip(0,1),cv2.warpAffine(m,M,(d,d),flags=f).clip(0,1))
def papel(W,H,cor,horizonte=None,luz=(.28,.18),seed=3,forca=1.0,parede=None):
    """fundo de papel com luz macia; horizonte = fracao da altura onde o chao encontra a parede (curva suave)"""
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); x=xx/W; y=yy/H
    base=np.array(cor,np.float32)/255; lin=srgb2lin(base)
    r=np.sqrt(((x-luz[0])*W/H)**2*1.0+((y-luz[1]))**2)
    L=1.13-.36*forca*np.clip(r,0,1.4)**1.25
    img=np.repeat(L[...,None],3,2)*lin
    if horizonte is not None:
        t=np.clip((y-horizonte)/.10+.5,0,1); t=t*t*(3-2*t)  # 0 parede, 1 chao
        p=np.array(parede if parede is not None else cor,np.float32)/255; plin=srgb2lin(p)
        LW=(.94-.22*forca*np.clip(np.sqrt(((x-luz[0])*W/H)**2+(y-luz[1]*.6)**2),0,1.4))
        wall=np.repeat(LW[...,None],3,2)*plin
        chao=img*(1.0+.05*np.clip((y-horizonte)/(1-horizonte),0,1))[...,None]
        img=wall*(1-t[...,None])+chao*t[...,None]
    rng=np.random.default_rng(seed); g=rng.normal(0,1,(H,W)).astype(np.float32); g=cv2.GaussianBlur(g,(0,0),.7)*1.6+cv2.resize(rng.normal(0,1,(H//6,W//6)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*.35
    img*=1+.010*g[...,None]
    return img.astype(np.float32)
def sombra(A,vb,pitch,dirx=.75,dird=.45,zen=48,prof=0.0,forca=.55,contato=.62,ao=.38,esc=1.0,deitado=False):
    """A: alpha no quadro final. vb: linha da base. retorna fator multiplicativo (0..1)"""
    H,W=A.shape; q=2; a=cv2.resize(A,(W//q,H//q),interpolation=cv2.INTER_AREA); h,w=a.shape; vbq=vb/q
    p=np.radians(pitch); tz=np.tan(np.radians(zen)); u=esc*max(W,H)/1500/q
    if deitado:
        s1=cv2.GaussianBlur(np.roll(np.roll(a,int(7*u),0),int(6*u),1),(0,0),6*u); s2=cv2.GaussianBlur(np.roll(np.roll(a,int(22*u),0),int(18*u),1),(0,0),26*u)
        f=(1-contato*s1)*(1-forca*.75*s2)
        return cv2.resize(f.astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR)
    k1=tz*dirx/np.cos(p); k2=tz*dird*np.tan(p)
    yy=np.arange(h,dtype=np.float32)[:,None]; z=np.clip((vbq-yy)/max(1,vbq-np.where(a.max(1)>.3)[0].min()),0,1)
    faixas=[(np.clip(1-z/.30,0,1),5*u),(np.clip(1-np.abs(z-.30)/.32,0,1),14*u),(np.clip((z-.30)/.32,0,1),30*u)]
    fora=np.ones((h,w),np.float32); passos=max(1,int(np.ceil(prof*h/10)))+0
    for peso,sig in faixas:
        b=a*peso; acc=np.zeros((h,w),np.float32)
        for i in range(passos+1):
            t=prof*h*(i/max(1,passos)); vv=vbq-t
            M=np.float32([[1,-k1,k1*vbq],[0,k2,vv-k2*vbq]])
            acc=np.maximum(acc,cv2.warpAffine(b,M,(w,h),flags=cv2.INTER_LINEAR))
        fora*=1-cv2.GaussianBlur(acc,(0,0),sig)*forca
    # contato: faixa fina embaixo da base + oclusao larga
    desce=np.zeros_like(a); d=max(1,int(round(5*u))); desce[d:]=a[:-d]
    base=np.exp(-((yy-vbq)/(26*u))**2).astype(np.float32); base=np.where(yy>vbq,1,base)
    fina=cv2.GaussianBlur(desce*np.clip(base,0,1),(0,0),3.2*u)
    larga=cv2.GaussianBlur(a*np.exp(-np.clip(vbq-yy,0,None)/(70*u)).astype(np.float32),(0,0),24*u)
    fora*=(1-contato*np.clip(fina*1.15,0,1))*(1-ao*np.clip(larga*1.5,0,1))
    return cv2.resize(fora.astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR)
def monta(rgb,m,cor,W=1600,H=2000,alt=.66,larg=.80,cx=.5,base=.80,pitch=45,horizonte=None,parede=None,luz=(.28,.18),rebate=.20,tom=None,**som):
    """alt/larg = tamanho maximo da peca no quadro; base = linha da base (fracao)"""
    h,w=m.shape; e=min(alt*H/h,larg*W/w); nh,nw=int(h*e),int(w*e)
    it=cv2.INTER_AREA if e<1 else cv2.INTER_LANCZOS4
    p=cv2.resize(rgb,(nw,nh),interpolation=it).clip(0,1); a=cv2.resize(m,(nw,nh),interpolation=it).clip(0,1)
    p=nitido(p,1.1,.45 if e<1 else .35)
    x0=int(cx*W-nw/2); y1=int(base*H); y0=y1-nh
    P=np.zeros((H,W,3),np.float32); A=np.zeros((H,W),np.float32)
    xa,xb,ya,yb=max(0,x0),min(W,x0+nw),max(0,y0),min(H,y1)
    P[ya:yb,xa:xb]=p[ya-y0:yb-y0,xa-x0:xb-x0]; A[ya:yb,xa:xb]=a[ya-y0:yb-y0,xa-x0:xb-x0]
    fundo=papel(W,H,CORES[cor] if isinstance(cor,str) else cor,horizonte,luz,parede=(CORES[parede] if isinstance(parede,str) else parede))
    S=sombra(A,y1-som.pop('sobe',0)*H,pitch,**som)
    fundo=fundo*S[...,None]
    PL=srgb2lin(P)
    # rebatimento da cor do papel na peca, mais forte perto da base e nas bordas
    c=srgb2lin(np.array(CORES[cor] if isinstance(cor,str) else cor,np.float32)/255); c=c/c.max()
    yy=(np.arange(H,dtype=np.float32)[:,None]-y0)/max(1,nh); dist=cv2.distanceTransform((A>.5).astype(np.uint8),cv2.DIST_L2,3)
    borda=np.exp(-dist/(.035*H)); k=rebate*np.clip(.30+.70*np.clip(yy,0,1)**2,0,1)*(.45+.55*borda)
    PL=PL*(1-k[...,None]*(1-c))
    if tom is not None: PL=PL*np.array(tom,np.float32)
    out=PL*A[...,None]+fundo*(1-A[...,None])
    return (lin2srgb(out).clip(0,1)*255+.5).astype(np.uint8)
def salva(img,nome,q=94):
    cv2.imwrite(nome,img[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,q])
