"""Trilha simples e original para os reels: marimba, baixo macio e o som baixinho da impressora."""
import numpy as np, sys, wave
SR=48000; rng=np.random.default_rng(7)
nota=lambda m: 440*2**((m-69)/12)
def marimba(f,d=.9,v=1):
    t=np.arange(int(SR*d))/SR; return v*(np.sin(2*np.pi*f*t)*np.exp(-t*6)+.32*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22)+.10*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*60))*np.minimum(1,t/.002)
def baixo(f,d,v=1):
    t=np.arange(int(SR*d))/SR; e=np.minimum(1,t/.012)*np.exp(-t*1.7)*np.clip((d-t)/.05,0,1); return v*e*(np.sin(2*np.pi*f*t)+.25*np.sin(4*np.pi*f*t))
def tapete(fs,d,v=1):
    t=np.arange(int(SR*d))/SR; e=np.minimum(1,t/.5)*np.clip((d-t)/.6,0,1); s=0
    for f in fs:
        for k in (-1,1): s=s+np.sin(2*np.pi*f*(1+k*.0018)*t+k)+.3*np.sin(4*np.pi*f*(1+k*.001)*t)
    return v*e*s/len(fs)
def bloco(v=1):
    t=np.arange(int(SR*.09))/SR; return v*np.sin(2*np.pi*(900+500*np.exp(-t*90))*t)*np.exp(-t*55)
def chocalho(v=1):
    n=rng.normal(0,1,int(SR*.05)); n=np.diff(n,prepend=0); return v*n*np.exp(-np.arange(len(n))/SR*90)
def impressora(d,v=1):
    n=int(SR*d); t=np.arange(n)/SR; x=np.convolve(rng.normal(0,1,n),np.hanning(28)/14,'same'); x-=np.convolve(x,np.ones(220)/220,'same')
    f=380+130*np.sign(np.sin(2*np.pi*3.1*t)); f=np.convolve(f,np.hanning(1800)/900,'same'); tom=np.sin(2*np.pi*np.cumsum(f)/SR)*.35
    return v*(x*.8+tom)*np.minimum(1,t/.05)*np.clip((d-t)/.08,0,1)
def faz(dur,imp,pops,arq):
    N=int(SR*(dur+1)); L=np.zeros(N); R=np.zeros(N)
    def poe(s,t,pan=0):
        i=int(t*SR); s=s[:max(0,N-i)]; L[i:i+len(s)]+=s*np.cos((pan+1)*np.pi/4)*1.2; R[i:i+len(s)]+=s*np.sin((pan+1)*np.pi/4)*1.2
    bt=60/104/2; ac=[(60,64,67,71),(57,60,64,67),(53,57,60,64),(55,59,62,67)]; pad=[0,2,1,3,2,1,3,2]; b=0; t=0; comp=8*bt
    while t<dur:
        a=ac[b%4]
        poe(tapete([nota(m) for m in a],comp+.5,.035),t); poe(baixo(nota(a[0]-24),comp*.62,.26),t); poe(baixo(nota(a[0]-24),comp*.3,.18),t+5*bt)
        for i,k in enumerate(pad):
            if t+i*bt<dur-.5: poe(marimba(nota(a[k]+12),v=.20 if i%2 else .27),t+i*bt,(-.35,.35)[i%2])
        for i in range(8): poe(chocalho(.018 if i%2 else .010),t+i*bt,.2)
        t+=comp; b+=1
    for a,z in imp: poe(impressora(z-a,.040),a)
    for q in pops: poe(bloco(.16),q); poe(marimba(nota(84),.7,.20),q,.15); poe(marimba(nota(88),.7,.15),q+.07,-.15)
    ir=rng.normal(0,1,(2,int(SR*.9)))*np.exp(-np.arange(int(SR*.9))/SR*7.5); m=[]
    for x,h in ((L,ir[0]),(R,ir[1])):
        n=len(x)+len(h); w=np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(h,n),n)[:len(x)]; m.append(x+w*.012)
    y=np.stack(m,1)[:int(SR*dur)]; y=np.tanh(y*1.5); y*=.78/np.abs(y).max(); f=int(SR*.7); y[-f:]*=np.linspace(1,0,f)[:,None]**1.4; y[:240]*=np.linspace(0,1,240)[:,None]
    with wave.open(arq,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes())
    print(arq,'rms dB %.1f'%(20*np.log10(np.sqrt((y**2).mean()))))
