(() => {
'use strict';
/* Lilla em 3D: base dos desenhos em 3D (vaso e chaveiro). WebGL2 puro, sem biblioteca.
   O build junta este arquivo com vaso.js e com chaveiro.js, dentro de uma função só. */

const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const linear = hex => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
const limita = (x, a, b) => Math.min(b, Math.max(a, x));
const macio = (a, b, x) => { x = limita((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* leve: aparelho sem placa de vídeo. Aí nada se anima sozinho, só redesenha quando a pessoa mexe. */
const abrirGL = (tela, aceitaLento) => tela.getContext('webgl2', {
  alpha: true, antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: !aceitaLento
});

/* Compila tudo sem parar a página: pede a compilação e só pergunta o resultado quando estiver pronto. */
const compilar = (g, fontes) => new Promise((ok, erro) => {
  const paralelo = g.getExtension('KHR_parallel_shader_compile');
  const feitos = Object.entries(fontes).map(([nome, [vs, fs]]) => {
    const p = g.createProgram(), partes = [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].map(([tipo, texto]) => {
      const s = g.createShader(tipo);
      g.shaderSource(s, '#version 300 es\nprecision highp float;precision highp int;\nfloat sv(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\n' + texto);
      g.compileShader(s);
      g.attachShader(p, s);
      return s;
    });
    g.linkProgram(p);
    return { nome, p, partes };
  });
  const espera = () => {
    if (g.isContextLost()) return erro(Error('contexto perdido'));
    if (paralelo && feitos.some(f => !g.getProgramParameter(f.p, paralelo.COMPLETION_STATUS_KHR))) return setTimeout(espera, 24);
    const saida = {};
    for (const { nome, p, partes } of feitos) {
      if (!g.getProgramParameter(p, g.LINK_STATUS)) return erro(Error(nome + ': ' + partes.map(s => g.getShaderInfoLog(s)).join(' ') + g.getProgramInfoLog(p)));
      const u = {};
      for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) {
        const a = g.getActiveUniform(p, i);
        u[a.name] = [g.getUniformLocation(p, a.name), a.type];
      }
      saida[nome] = { p, u };
    }
    ok(saida);
  };
  espera();
});

/* Liga o programa e passa os valores que ele usa. Número, vetor ou matriz: o tipo vem do próprio programa. */
const usar = (g, prog, ...valores) => {
  g.useProgram(prog.p);
  for (const grupo of valores) for (const nome in grupo) {
    const alvo = prog.u[nome], v = grupo[nome];
    if (!alvo) continue;
    const [l, t] = alvo;
    if (t === g.FLOAT) g.uniform1f(l, v);
    else if (t === g.FLOAT_VEC2) g.uniform2fv(l, v);
    else if (t === g.FLOAT_VEC3) g.uniform3fv(l, v);
    else if (t === g.FLOAT_VEC4) g.uniform4fv(l, v);
    else if (t === g.FLOAT_MAT4) g.uniformMatrix4fv(l, false, v);
    else g.uniform1i(l, v);
  }
};

const malhaGL = (g, prog, dados, tam, attrs, indices) => {
  const v = g.createVertexArray();
  g.bindVertexArray(v);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, dados instanceof Float32Array ? dados : new Float32Array(dados), g.STATIC_DRAW);
  attrs.forEach(([nome, n, de]) => {
    const l = g.getAttribLocation(prog.p, nome);
    if (l < 0) return;
    g.enableVertexAttribArray(l);
    g.vertexAttribPointer(l, n, g.FLOAT, false, tam * 4, de * 4);
  });
  if (indices) {
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), g.STATIC_DRAW);
  }
  g.bindVertexArray(null);
  return v;
};

/* Desenha só enquanto aparece na tela e enquanto algo se mexe. Se o aparelho não acompanha, baixa a
   resolução um pouco; se baixar não ajudou (celular em economia de bateria), volta para a boa. */
const animar = (tela, quadro, leve) => {
  let ve = false, antes = 0, pedido = 0, mudou = true, escala = 1, soma = 0, n = 0, media = 0, travado = leve;
  const medida = { larg: 0, alt: 0 };
  const passo = t => {
    pedido = 0;
    if (!ve) return;
    const cru = t - antes, dt = limita(cru / 1000, .001, .05);
    antes = t;
    if (mudou) {
      mudou = false;
      medida.larg = tela.clientWidth; medida.alt = tela.clientHeight;
      const d = leve ? 1 : limita(devicePixelRatio || 1, 1.5, 2) * escala;
      const cabe = Math.min(1, Math.sqrt(2.6e6 / Math.max(1, medida.larg * medida.alt * d * d)));
      const w = Math.round(medida.larg * d * cabe), h = Math.round(medida.alt * d * cabe);
      if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    }
    if (!medida.larg || !medida.alt) return;
    const segue = quadro(dt, medida);
    if (!travado && segue && cru < 250) {
      soma += cru;
      if (++n === 40) {
        const agora = soma / n;
        soma = n = 0;
        if (media) { if (agora > media * .88) { escala /= .75; travado = true; mudou = true; } media = 0; }
        else if (agora > 22 && escala > .6) { media = agora; escala *= .75; mudou = true; }
      }
    }
    if (segue) acorda();
  };
  const acorda = () => { if (!pedido && ve) pedido = requestAnimationFrame(passo); };
  new IntersectionObserver(e => {
    ve = e[e.length - 1].isIntersecting;
    antes = performance.now();
    if (!ve && pedido) { cancelAnimationFrame(pedido); pedido = 0; }
    acorda();
  }).observe(tela);
  const outra = () => { mudou = true; acorda(); };
  if (window.ResizeObserver) new ResizeObserver(outra).observe(tela); else addEventListener('resize', outra);
  return acorda;
};

/* Arrastar para girar. No celular, arrastar para cima e para baixo continua rolando a página. */
const arrastar = (tela, mexe, pega) => {
  let de = null;
  tela.addEventListener('pointerdown', e => {
    if (e.button) return;
    de = [e.clientX, e.clientY];
    tela.setPointerCapture(e.pointerId);
    tela.classList.add('pega');
    if (pega) pega(true);
  });
  tela.addEventListener('pointermove', e => {
    if (!de) return;
    mexe(e.clientX - de[0], e.clientY - de[1]);
    de = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => tela.addEventListener(n, () => {
    if (!de) return;
    de = null;
    tela.classList.remove('pega');
    if (pega) pega(false);
  }));
};

/* O estúdio: duas luzes grandes de lado e uma de cima, como nas fotos das peças. */
const LUZ = `
vec3 estudio(vec3 r){
  float a=atan(r.x,r.z),y=r.y;
  vec3 c=mix(vec3(.045,.012,.028),vec3(.30,.21,.36),sv(-.35,.95,y));
  c+=vec3(1.95,1.80,1.86)*sv(.52,.24,abs(a+.85))*sv(-.45,-.05,y)*sv(.98,.70,y);
  c+=vec3(1.10,.78,1.30)*sv(.26,.05,abs(a-1.62))*sv(-.5,-.1,y)*sv(.98,.75,y);
  c+=vec3(.85)*sv(.72,.95,y);
  return c;
}
vec3 tom(vec3 x){return (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);}
vec3 filme(vec3 x){x*=.92;float m=max(max(x.r,x.g),max(x.b,1e-4));return pow(clamp(mix(tom(x),x*tom(vec3(m)).r/m,.62),0.,1.),vec3(1./2.2));}
`;
/* Lilla em 3D: o vaso que a pessoa monta. Ela mexe na forma, vê a prévia, dá o ok e ele se imprime.
   A forma é a mesma conta de fonte/ferramentas/vaso/forma.py, que faz o arquivo para a impressora.
   Medidas em decímetros: 20 cm de altura são 2.0, e a mesa tem os 25,6 cm da impressora. */

const raiz = document.querySelector('[data-vaso]');
if (raiz) {
  const acha = s => raiz.querySelector(s);
  const tela = acha('canvas'), alvo = acha('[data-vaso-alvo]'), cota = acha('[data-vaso-cota]'), form = acha('[data-vaso-form]');
  const botao = acha('[data-vaso-imprimir]'), estado = acha('[data-vaso-estado]'), pedir = acha('[data-vaso-pedir]');
  const dados = JSON.parse(raiz.dataset.vaso);
  const CAMPOS = ['n', 'tw', 'b', 'm', 'h'], VOLTAS = 36, PASSO = 1 / VOLTAS, TAU = Math.PI * 2, MESA = 1.28;
  const cores = [...form.querySelectorAll('input[name=cor]')].map(i => ({
    campo: i, hex: i.value, nome: i.parentNode.textContent.trim().toLowerCase(),
    id: i.parentNode.textContent.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  }));

  /* ---------- a forma, em números ---------- */
  const quer = {}, suave = {};
  let cor = cores.find(c => c.campo.checked) || cores[0];
  const raios = s => {
    const b = s.b / 100, m = s.m / 100, r0 = .45 * Math.pow(s.h / 20, .85), r2 = r0 * (.8 + .24 * b);
    return [r0, r0 * (.96 + .8 * b), r2, r2 * (.98 + .7 * m)];
  };
  const curva = (a, ma, b, mb, t) => { const u = 1 - t; return a * u * u * (1 + 2 * t) + ma * t * u * u + b * t * t * (3 - 2 * t) - mb * t * t * u; };
  const raio = (R, v) => v < .4 ? curva(R[0], 1.25 * (R[1] - R[0]), R[1], 0, v / .4) : v < .76 ? curva(R[1], 0, R[2], 0, (v - .4) / .36)
    : curva(R[2], 0, R[3], 1.25 * (R[3] - R[2]), (v - .76) / .24);
  const fundura = n => .44 - .0275 * n;
  const folha = (R, n, k, v) => { // distância do centro da pétala ao eixo, raio da pétala e raio do vinco
    const c = Math.cos(Math.PI / n), q = 1 - k * (.62 + .38 * v * v * (3 - 2 * v)), d = (1 - q * q) / (2 * (1 - q * c)), r = raio(R, v);
    return [r * d, r * (1 - d), r * q];
  };
  const borda = (f, a) => { const s = f[0] * Math.sin(a); return f[0] * Math.cos(a) + Math.sqrt(Math.max(f[1] * f[1] - s * s, 0)); };

  /* Gramas e horas do vaso, conferidas no fatiador, e o preço pela mesma conta do simulador */
  const conta = s => {
    const R = raios(s), k = fundura(s.n), f = Math.PI / s.n, N = 40;
    let volta = 0, larg = 0;
    for (let i = 0; i < N; i++) {
      const [d, p, q] = folha(R, s.n, k, (i + .5) / N);
      volta += 20 * s.n * (p - .0063) * Math.atan2(q * Math.sin(f), q * Math.cos(f) - d) / N;
      larg = Math.max(larg, d + p);
    }
    const P = dados.conta, g = P.g[0] * volta * s.h + P.g[1] * R[0] * R[0] * 100, h = s.h * (P.h[0] + P.h[1] * volta + P.h[2] * s.n) + P.h[3];
    return { g, h, larg: larg * 20, preco: Math.ceil((P.r[0] + P.r[1] * g + P.r[2] * h) / 5 - 1e-9) * 5 };
  };

  /* ---------- o que muda na página ---------- */
  let modo = '', prog = 0, tempo = 10, acorda = () => {}, desenha = null, pressa = 1;
  const camadas = () => quer.h * 50; // 0,2 mm por camada
  const codigo = () => CAMPOS.map(c => quer[c]).join('-') + '-' + cor.id;
  const diz = t => { if (estado.textContent !== t) estado.textContent = t; };
  const mostra = () => {
    CAMPOS.forEach(c => {
      const i = form.elements[c], o = i.parentNode.querySelector('output');
      i.value = quer[c];
      i.style.setProperty('--p', (quer[c] - i.min) / (i.max - i.min));
      o.textContent = quer[c] + (i.dataset.un || '');
    });
    cor.campo.checked = true;
    raiz.style.setProperty('--tinta', cor.hex);
    const { preco } = conta(quer), link = location.origin + '/vaso/#' + codigo();
    acha('[data-vaso-ficha]').textContent = quer.h + ' cm, ' + cor.nome;
    acha('[data-vaso-cor]').textContent = cor.nome;
    acha('[data-vaso-preco]').textContent = 'R$ ' + preco;
    pedir.href = dados.zap + '?text=' + encodeURIComponent('Olá! Montei este vaso no site da Lilla em 3D e quero um:\n' + link + '\n' + quer.h + ' cm de altura, cor ' + cor.nome + ', R$ ' + preco + '.');
    if (dados.link && modo) history.replaceState(null, '', '#' + codigo());
  };
  const fase = novo => {
    modo = raiz.dataset.modo = novo;
    botao.setAttribute('aria-disabled', novo === 'imprimindo');
    botao.style.setProperty('--p', 0);
    botao.textContent = novo === 'previa' ? 'Dar o ok e imprimir' : novo === 'pronto' ? 'Imprimir de novo' : 'Imprimindo';
    diz(novo === 'previa' ? 'Esta é a prévia. Gostou? Dê o ok e ela imprime.'
      : novo === 'pronto' ? 'Pronto. Aqui foram segundos, na impressora são algumas horas.' : 'Imprimindo o seu vaso, camada por camada.');
    acorda();
  };
  const imprime = () => { prog = calmo ? 2 : 0; pressa = 1; fase(calmo ? 'pronto' : 'imprimindo'); };
  const muda = (novo, corNova) => {
    const antes = quer.n;
    Object.assign(quer, novo);
    if (antes && antes !== quer.n) suave.dobra = calmo ? 1 : 0; // as pétalas nascem de novo
    if (corNova && corNova !== cor) troca(corNova);
    mostra();
  };

  /* A cor nova sobe pela peça, como na seção "Escolha a cor" */
  let corA = linear(cor.hex), corB = corA, onda = 2;
  const troca = nova => { corA = corB; cor = nova; corB = linear(nova.hex); onda = calmo ? 2 : -.02; };

  const doLink = () => {
    const m = /^#(\d+)-(\d+)-(\d+)-(\d+)-(\d+)(?:-([a-z-]+))?$/.exec(location.hash);
    if (!m) return false;
    const novo = {};
    for (let i = 0; i < 5; i++) { const c = form.elements[CAMPOS[i]]; novo[CAMPOS[i]] = limita(Math.round(+m[i + 1]), +c.min, +c.max); }
    muda(novo, cores.find(c => c.id === m[6]));
    return true;
  };
  /* Vasos que ficam bonitos. O sorteio parte de um deles e muda um pouco. */
  const BONS = [[4, 100, 50, 55, 20], [5, 130, 35, 70, 21], [6, 60, 85, 30, 17], [3, 150, 45, 60, 22], [8, 90, 70, 60, 18], [7, 170, 25, 85, 23],
    [5, 0, 90, 20, 16], [9, 120, 60, 90, 19], [4, 180, 15, 95, 24], [6, 150, 60, 45, 15], [3, 60, 95, 25, 14], [9, 40, 100, 10, 17]];
  let ultimo = 0;
  const inventa = () => {
    const i = (ultimo + 1 + Math.floor(Math.random() * (BONS.length - 1))) % BONS.length, p = BONS[ultimo = i], novo = {};
    CAMPOS.forEach((c, k) => {
      const e = form.elements[c], folga = [0, 20, 10, 10, 1][k], passo = +e.step;
      novo[c] = limita(Math.round((p[k] + (Math.random() * 2 - 1) * folga) / passo) * passo, +e.min, +e.max);
    });
    muda(novo, cores[(cores.indexOf(cor) + 1 + Math.floor(Math.random() * (cores.length - 1))) % cores.length]);
    corA = corB; onda = 2; tempo = 6;
    if (calmo || !desenha) return imprime();
    fase('previa');
    clearTimeout(inventa.t);
    inventa.t = setTimeout(() => { if (modo === 'previa') imprime(); }, 900);
  };

  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    clearTimeout(inventa.t);
    if (e.target.name === 'cor') { muda({}, cores.find(c => c.campo === e.target)); acorda(); } else { muda({ [e.target.name]: +e.target.value }); tempo = 6; fase('previa'); }
    if (!desenha) ligar(true);
  });
  botao.addEventListener('click', () => { if (modo === 'imprimindo') pressa = 5; else imprime(); });
  acha('[data-vaso-outro]').addEventListener('click', () => { if (!desenha) ligar(true); inventa(); });
  addEventListener('hashchange', () => { if (dados.link && doLink()) imprime(); });

  /* ---------- o desenho ---------- */
  const FORMA = `
const float TAU=6.2831853;
uniform vec4 uF,uG;uniform vec2 uK,uQ;
float curva(float a,float ma,float b,float mb,float t){float u=1.-t;return a*u*u*(1.+2.*t)+ma*t*u*u+b*t*t*(3.-2.*t)-mb*t*t*u;}
float raio(float v){return v<.4?curva(uF.x,1.25*(uF.y-uF.x),uF.y,0.,v/.4):v<.76?curva(uF.y,0.,uF.z,0.,(v-.4)/.36):curva(uF.z,0.,uF.w,1.25*(uF.w-uF.z),(v-.76)/.24);}
vec2 folha(float v){float k=1.-uK.x*(.62+.38*v*v*(3.-2.*v)),d=(1.-k*k)/(2.*(1.-k*cos(TAU*.5/uG.x)));return raio(v)*vec2(d,1.-d);}
float borda(vec2 f,float a){float s=f.x*sin(a);return f.x*cos(a)+sqrt(max(f.y*f.y-s*s,0.));}
float topo(float a){float f=fract(a/TAU);return max(0.,uQ.y*(floor(uQ.x-f)+f));}`;

  const CORPO = FORMA + `
in vec4 a;uniform mat4 uVP;uniform float uE,uFan;
out vec3 vP,vN;out vec4 vD;flat out float vT;
vec2 ponto(float ph,float lo,float v){float g=ph-uG.y*v+uK.y;return borda(folha(v),lo)*vec2(cos(g),sin(g));}
void main(){
  float n=uG.x,ph=(fract((float(gl_InstanceID)+a.x+.5)/n)-.5/n)*TAU,lo=a.x*TAU/n;
  float lim=topo(ph-uG.y*min(uQ.x*uQ.y,1.));lim=min(topo(ph-uG.y*lim),1.);
  float v=uFan>.5?max(a.y,lim):min(a.y,lim),e0=max(v-.004,0.),e1=min(v+.004,1.),g=ph-lo-uG.y*v+uK.y;
  vec2 p=ponto(ph,lo,v),m=normalize(p-folha(v).x*vec2(cos(g),sin(g))),dp=(ponto(ph,lo,e1)-ponto(ph,lo,e0))/(e1-e0);
  vec3 N=normalize(vec3(m.x,-dot(m,dp)/uG.z,m.y));
  if(a.z>.5){vec2 r=normalize(p);p-=abs(a.x)>.499?r*uG.w/max(dot(r,m),.3):m*uG.w;N=-N;}
  if(a.z>1.5)p=vec2(0);
  if(a.w>.5)N=vec3(0,1,0);
  vP=vec3(p.x,a.w>1.5?min(.012,lim*uG.z):v*uG.z,p.y);vN=N;vD=vec4(v,a.x,min(a.z,1.),lim);vT=a.w;
  gl_Position=uVP*vec4(vP.x,vP.y*uE,vP.z,1.);
}`;

  const PLASTICO = LUZ + `
in vec3 vP,vN;in vec4 vD;flat in float vT;out vec4 o;
uniform vec4 uG;uniform vec2 uK,uQ;uniform vec3 uOlho,uCorA,uCorB,uBico;uniform float uOnda,uCalor,uE;
void main(){
  vec3 olho=vec3(uOlho.x,uOlho.y*uE,uOlho.z),V=normalize(olho-vP),N=normalize(vN);
  float sai=1.;
  if(uE<0.){vec2 i=olho.xz+(vP.xz-olho.xz)*(olho.y/(olho.y-vP.y));if(max(abs(i.x),abs(i.y))>${MESA})discard;sai=.30*exp(-vP.y*3.6);if(sai<.01)discard;}
  float parede=step(vT,.5),dentro=vD.z,f=vP.y*42.,w=fwidth(f),x=fract(f)-.5,k=parede*clamp(1.45-w*2.1,0.,1.);
  N=normalize(N+vec3(0,x*1.05*k*sv(.5,.5-w,abs(x)),0));
  float sulco=1.-k*.30*sv(.5-max(.2,w*1.2),.5,abs(x));
  float junta=sv(uOnda-.007,uOnda+.007,vD.x);
  vec3 cor=mix(uCorB,uCorA,junta);
  vec3 K=normalize(vec3(-.60,.60,.62)),F=normalize(vec3(.93,.20,-.32));
  float d=clamp((dot(N,K)+.28)/1.28,0.,1.);d*=d;
  float oc=1.-(1.-dentro)*parede*.62*pow(sv(.20,.5,abs(vD.y)),1.6)*clamp(uK.x*3.,0.,1.);
  oc*=mix(.42+.58*sv(-.03,.26,vP.y),.10+.90*exp(-(vD.w-vD.x)*uG.z*1.5),dentro*parede);
  if(vT>1.5)oc=.10+.55*exp(-vD.w*uG.z*1.5);
  vec3 amb=mix(vec3(.13,.05,.09),vec3(.30,.245,.33),.5+.5*N.y);
  float b=pow(clamp(dot(N,F)*.5+.5,0.,1.),4.5);
  vec3 c=cor*(d*1.72*vec3(1.,.975,.96)*mix(1.,oc,.75)+amb*oc+vec3(.62,.42,.80)*b*oc*.75);
  float fr=.042+.62*pow(1.-clamp(dot(N,V),0.,1.),4.5);
  c+=estudio(reflect(-V,N))*fr*oc*(1.-.7*dentro);
  c*=sulco;
  float quente=exp(-max(uQ.x-vD.x/uQ.y,0.)*.8)*uCalor*(1.-.6*dentro);
  c=mix(c,vec3(1.9,.52,.13),quente*.88);
  c+=vec3(1.7,.62,.22)*exp(-abs(vD.x-uOnda)*70.)*step(uOnda,1.02)*step(-.01,uOnda)*parede*.8;
  vec3 L=uBico-vP;c+=cor*vec3(1.6,.55,.2)*uCalor*.05/(.02+dot(L,L)*3.4);
  o=uE<0.?vec4(filme(c)*sai,0.):vec4(filme(c),1.);
}`;

  const FANTASMA = `
in vec3 vP,vN;in vec4 vD;flat in float vT;out vec4 o;uniform vec3 uOlho;uniform float uForca;
float linha(float x,float w){float f=abs(fract(x-.5)-.5)/fwidth(x);return 1.-sv(w-.6,w+.6,f);}
void main(){
  float b=pow(1.-abs(dot(normalize(vN),normalize(uOlho-vP))),1.9);
  float l=linha(vP.y*10.,.7)*.30+linha(vD.y*6.,.5)*.12+sv(.485,.5,abs(vD.y))*.30;
  float beira=sv(.012,0.,min(vP.y,1e3))*.5+sv(.994,1.,vD.x)*.8;
  o=vec4(vec3(.80,.69,.94)*(b*.70+l+beira+.03)*uForca,0.);
}`;

  const CHAO_V = FORMA + `
in vec2 a;uniform mat4 uVP;out vec2 vX;out float vS;
void main(){
  vX=a*${MESA + .02};float s=0.,alto=min(uQ.x*uQ.y,1.);
  for(int i=0;i<16;i++){
    float v=(float(i)+.3)/16.*alto,y=v*uG.z;vec2 q=vX+vec2(-.46,.40)*y;
    float an=atan(q.y,q.x)-uK.y+uG.y*v,t=TAU/uG.x,su=.025+.17*y;
    s=max(s,sv(borda(folha(v),an-t*floor(an/t+.5))+su,borda(folha(v),an-t*floor(an/t+.5))-su,length(q))*(1.-.42*v));
  }
  vS=s;gl_Position=uVP*vec4(vX.x,0.,vX.y,1.);
}`;
  const CHAO_F = FORMA + `
in vec2 vX;in float vS;out vec4 o;uniform vec3 uBico;uniform float uCalor,uCheio;uniform sampler2D uT;
float ln(float x){float f=abs(fract(x-.5)-.5)/fwidth(x);return 1.-sv(.1,1.1,f);}
void main(){
  vec2 d=abs(vX)-${MESA}+.11;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-.11,w=fwidth(sd),r=length(vX);
  vec3 c=vec3(.150,.047,.098)*(1.22-.36*r)+vec3(.10,.055,.09)*exp(-dot(vX-vec2(-.7,.5),vX-vec2(-.7,.5))*.9);
  c+=vec3(.36,.22,.38)*max(ln(vX.x*3.125),ln(vX.y*3.125))*.115;
  c+=vec3(.50,.32,.52)*sv(w*1.6,0.,abs(sd+.045))*.22;
  float an=atan(vX.y,vX.x)-uK.y,t=TAU/uG.x,b=borda(folha(0.),an-t*floor(an/t+.5));
  float som=max(vS*.80,sv(b+.20,b-.03,r)*.88)*uCheio;
  c*=1.-som;
  vec2 q=vX-uBico.xz;c+=vec3(1.,.34,.10)*uCalor*.040/(.05+dot(q,q)*2.6+uBico.y*uBico.y*5.);
  vec2 e=(vX-vec2(-1.17,.985))/vec2(.90,.225);
  if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.)c+=vec3(.52,.36,.60)*texture(uT,vec2(.25+.75*e.x,e.y)).a*.55*(1.-som);
  float a=sv(w,-w,sd)*.96;o=vec4(pow(c,vec3(1./2.2))*a,a);
}`;

  const METAL_V = `
in vec3 a,n;in float m;uniform mat4 uVP;uniform vec3 uPos;out vec3 vP,vN,vL;flat out float vM;
void main(){vL=a;vP=a+uPos;vN=n;vM=m;gl_Position=uVP*vec4(vP,1.);}`;
  const METAL_F = LUZ + `
in vec3 vP,vN,vL;flat in float vM;out vec4 o;uniform vec3 uOlho,uPos,uCorB;uniform vec2 uCorte;uniform float uCalor,uVis;uniform sampler2D uT;
void main(){
  vec3 N=normalize(vN),V=normalize(uOlho-vP),c;float f=.10;int m=int(vM+.5);
  if(m==0){c=vec3(.95,.60,.20);f=.75;}else if(m==1){c=vec3(.165,.060,.108);f=.10;}else if(m==2){c=vec3(.62,.48,.73);f=.085;}
  else if(m==3){c=vec3(.040,.016,.028);f=.09;}else if(m==4){c=mix(uCorB,vec3(.8),.25);f=.16;}else{c=vec3(.30,.13,.22);f=.10;}
  if(m==2&&N.z>.7){vec2 e=(vL.xy-vec2(0.,.475))/.24+.5;if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){vec4 t=texture(uT,vec2(e.x*.25,1.-e.y));c=mix(c,pow(t.rgb/max(t.a,.01),vec3(2.2)),t.a);}}
  float d=clamp((dot(N,normalize(vec3(-.60,.60,.62)))+.3)/1.3,0.,1.);d*=d;
  float b=pow(clamp(dot(N,normalize(vec3(.93,.20,-.32)))*.5+.5,0.,1.),5.);
  c=c*(d*1.45+.13+vec3(.62,.42,.80)*b*.6)+estudio(reflect(-V,N))*f*(m==0?c*1.4:vec3(1.))*.8;
  c+=vec3(1.,.36,.10)*uCalor*exp(-(vP.y-uPos.y)*12.)*(m==0?1.2:.5);
  float some=uVis*sv(uCorte.x,uCorte.y,abs(vP.x));
  o=vec4(filme(c)*some,some);
}`;

  const montar = async (g, leve) => {
    const P = await compilar(g, { vaso: [CORPO, PLASTICO], fan: [CORPO, FANTASMA], chao: [CHAO_V, CHAO_F], metal: [METAL_V, METAL_F] });

    /* uma pétala: parede de fora, de dentro, borda e fundo. A placa de vídeo repete n vezes. */
    const S = 40, FV = 110, DV = 56, pts = [], idx = [];
    const grade = (linhas, colunas, f) => {
      const b = pts.length / 4;
      for (let j = 0; j <= linhas; j++) for (let i = 0; i <= colunas; i++) pts.push(...f(i / colunas - .5, j / linhas));
      for (let j = 0; j < linhas; j++) for (let i = 0; i < colunas; i++) { const p = b + j * (colunas + 1) + i, q = p + colunas + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    };
    grade(FV, S, (x, v) => [x, v, 0, 0]);
    const soParede = idx.length;
    grade(DV, S, (x, v) => [x, 1 - v, 1, 0]);
    grade(1, S, (x, v) => [x, 1, v, 1]);
    grade(1, S, (x, v) => [x, .006, 1 + v, 2]);
    const vaso = malhaGL(g, P.vaso, pts, 4, [['a', 4, 0]], idx), fan = malhaGL(g, P.fan, pts, 4, [['a', 4, 0]], idx);

    const M = 44, mp = [], mi = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) mp.push(i / M * 2 - 1, j / M * 2 - 1);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const p = j * (M + 1) + i, q = p + M + 1; mi.push(p, q, p + 1, p + 1, q, q + 1); }
    const chao = malhaGL(g, P.chao, mp, 2, [['a', 2, 0]], mi);

    /* cabeçote, barra e beira da mesa */
    const tri = (s, a, b, c, na, nb, nc, m) => { s.push(...a, ...na, m, ...b, ...nb, m, ...c, ...nc, m); };
    const caixa = (s, x, y, z, w, h, d, r, m) => {
      const B = [w / 2, h / 2, d / 2], C = [x, y, z], passos = b => [-b, -b + r * .12, -b + r * .42, -b + r, b - r, b - r * .42, b - r * .12, b];
      [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(([e, u, v]) => [-1, 1].forEach(l => {
        const U = passos(B[u]), W = passos(B[v]), pt = (i, j) => {
          const p = []; p[e] = l * B[e]; p[u] = U[i]; p[v] = W[j];
          const q = p.map((k, n) => limita(k, r - B[n], B[n] - r)), n = p.map((k, i) => k - q[i]), L = Math.hypot(...n);
          return [q.map((k, i) => k + n[i] / L * r + C[i]), n.map(k => k / L)];
        };
        for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
          const [a, na] = pt(i, j), [b, nb] = pt(i + 1, j), [c, nc] = pt(i + 1, j + 1), [f, nf] = pt(i, j + 1);
          tri(s, a, b, c, na, nb, nc, m); tri(s, a, c, f, na, nc, nf, m);
        }
      }));
    };
    const torno = (s, perfil, m, lados, cx, cz) => {
      for (let k = 0; k < perfil.length - 1; k++) {
        const [r0, y0] = perfil[k], [r1, y1] = perfil[k + 1], L = Math.hypot(y1 - y0, r1 - r0) || 1, nr = (y1 - y0) / L, ny = (r0 - r1) / L;
        for (let i = 0; i < lados; i++) {
          const A = i / lados * TAU, B = (i + 1) / lados * TAU, p = (r, y, t) => [cx + r * Math.cos(t), y, cz + r * Math.sin(t)], n = t => [nr * Math.cos(t), ny, nr * Math.sin(t)];
          tri(s, p(r0, y0, A), p(r1, y1, A), p(r1, y1, B), n(A), n(A), n(B), m); tri(s, p(r0, y0, A), p(r1, y1, B), p(r0, y0, B), n(A), n(B), n(B), m);
        }
      }
    };
    const cab = [], barra = [], beira = [];
    torno(cab, [[.004, 0], [.011, .001], [.034, .050], [.034, .060]], 0, 24, 0, 0);
    torno(cab, [[.042, .060], [.042, .092], [0, .092]], 0, 6, 0, 0);
    caixa(cab, 0, .135, 0, .19, .085, .16, .02, 3);
    caixa(cab, -.155, .155, .02, .085, .13, .18, .025, 1);
    caixa(cab, .155, .155, .02, .085, .13, .18, .025, 1);
    caixa(cab, 0, .455, -.02, .42, .50, .32, .07, 2);
    caixa(cab, 0, .232, .015, .40, .075, .30, .03, 1);
    caixa(cab, 0, .72, -.03, .30, .075, .22, .03, 1);
    torno(cab, [[.030, .74], [.030, .80], [.018, .80], [.018, 3.4]], 4, 14, 0, -.03);
    caixa(barra, 0, .47, -.255, 15, .15, .10, .02, 1);
    caixa(barra, 0, .50, -.20, 15, .022, .02, .008, 5);
    const canto = [];
    for (let q = 0; q < 4; q++) for (let i = 0; i <= 6; i++) { const t = (q + i / 6) * Math.PI / 2; canto.push([(MESA - .11) * (q === 1 || q === 2 ? -1 : 1) + .11 * Math.cos(t), (MESA - .11) * (q > 1 ? -1 : 1) + .11 * Math.sin(t), Math.cos(t), Math.sin(t)]); }
    canto.forEach((p, i) => {
      const q = canto[(i + 1) % canto.length], a = [p[0], 0, p[1]], b = [q[0], 0, q[1]], c = [q[0], -.05, q[1]], d = [p[0], -.05, p[1]], n = [p[2], .25, p[3]], k = [q[2], .25, q[3]];
      tri(beira, a, b, c, n, k, k, 5); tri(beira, a, c, d, n, k, n, 5);
    });
    const at = [['a', 3, 0], ['n', 3, 3], ['m', 1, 6]], mCab = malhaGL(g, P.metal, cab, 7, at), mBar = malhaGL(g, P.metal, barra, 7, at), mBei = malhaGL(g, P.metal, beira, 7, at);

    /* a marca: vai no cabeçote e na beira da mesa */
    const tex = g.createTexture(), papel = document.createElement('canvas'), x = papel.getContext('2d');
    papel.width = 1024; papel.height = 256;
    const adesivo = () => {
      x.clearRect(0, 0, 1024, 256);
      x.save(); x.translate(128, 128);
      x.fillStyle = '#F7F0EB'; x.beginPath(); x.arc(0, 0, 122, 0, TAU); x.fill();
      x.scale(.80, .80); x.translate(-200, -200);
      const meia = (f, d) => { x.fillStyle = f; for (let i = 0; i < 4; i++) { x.save(); x.translate(200, 200); x.rotate(i * Math.PI / 2); x.translate(-200, -200); x.fill(new Path2D(d)); x.restore(); } };
      meia('#BEABC9', 'M200 200C174 174 130 98 200 82L200 200Z'); meia('#9479B0', 'M200 200C226 174 270 98 200 82L200 200Z');
      x.fillStyle = '#4E1A33'; x.beginPath(); x.arc(200, 200, 13, 0, TAU); x.fill();
      x.restore();
      x.fillStyle = '#fff'; x.font = '600 158px Fraunces, Georgia, serif'; x.textBaseline = 'middle';
      x.fillText('Lilla em 3D', 262, 132, 756);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, papel);
      g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      const an = g.getExtension('EXT_texture_filter_anisotropic');
      if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    };
    adesivo();
    if (document.fonts) document.fonts.load('600 40px Fraunces').then(() => { adesivo(); acorda(); }, () => {});

    g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.enable(g.CULL_FACE); g.clearColor(0, 0, 0, 0);
    CAMPOS.forEach(c => { suave[c] = quer[c]; });
    suave.dobra = 1;
    let giro = -.5, sobe = .245, solta = false, cabeca = 0, cheio = 1, folga = 12, luz = leve || calmo ? 1 : 0;
    const bico = [0, 3, 0], CLARO = [g.ONE, g.ONE], NORMAL = [g.ONE, g.ONE_MINUS_SRC_ALPHA];

    const quadro = (dt, { larg, alt }) => {
      const pula = calmo || leve;
      let mexe = false;
      for (const k in suave) { // a forma vai macia até o valor escolhido
        const fim = k === 'dobra' ? 1 : quer[k], d = fim - suave[k];
        if (k === 'n' || pula || Math.abs(d) < .002) suave[k] = fim; else { suave[k] += d * (1 - Math.exp(-dt * (k === 'dobra' ? 7 : 11))); mexe = true; }
      }
      if (modo === 'imprimindo') {
        prog += dt / tempo * (1 + PASSO) * pressa;
        const n = Math.min(camadas(), Math.max(1, Math.ceil(prog * camadas())));
        botao.style.setProperty('--p', limita(prog, 0, 1).toFixed(3));
        botao.textContent = 'Camada ' + n.toLocaleString('pt-BR') + ' de ' + camadas().toLocaleString('pt-BR');
        if (prog >= 1 + PASSO) { prog = 2; folga = 14; fase('pronto'); }
        mexe = true;
      }
      if (onda < 1.04) { onda += dt * .9; mexe = true; } else onda = 2;
      if (luz < 1) { luz = Math.min(1, luz + dt * 1.8); mexe = true; }
      if (!pula && !solta) {
        if (modo !== 'imprimindo') folga -= dt;
        const v = modo === 'imprimindo' ? .10 : .34 * macio(0, 3, folga);
        giro += v * dt;
        if (v > .001) mexe = true;
      }
      const alvoCab = modo === 'imprimindo' ? 1 : 0;
      if (Math.abs(alvoCab - cabeca) > .004) { cabeca += (alvoCab - cabeca) * (1 - Math.exp(-dt * (alvoCab ? 9 : 2.4))); mexe = true; } else cabeca = alvoCab;
      const alvoCheio = modo === 'previa' ? 0 : 1;
      if (pula) cheio = alvoCheio; else if (Math.abs(alvoCheio - cheio) > .004) { cheio += (alvoCheio - cheio) * (1 - Math.exp(-dt * 9)); mexe = true; } else cheio = alvoCheio;

      /* câmera: lente longa, um pouco de cima, com a base do vaso sempre no mesmo lugar */
      const H = suave.h / 10, D = 9.5, A = alvo.clientHeight, perto = 1 / (.55 + .0225 * suave.h);
      const px = Math.min(A * .415, alvo.clientWidth * .40) * perto, f = px * 2 * D / alt, prop = larg / alt, meio = H * .5;
      const cs = Math.cos(sobe), sn = Math.sin(sobe), olho = [0, meio + D * sn, D * cs], perto0 = 2, longe = 40;
      const ver = (x, y, z) => { const Y = y - olho[1], Z = z - olho[2]; return [x, cs * Y - sn * Z, sn * Y + cs * Z]; };
      const o0 = ver(0, 0, 0), oy = 1 - (alvo.clientHeight * .815 - tela.offsetTop) / alt * 2 - f * o0[1] / -o0[2];
      const col = (e, w) => [f / prop * e[0], f * e[1] - oy * e[2], (longe + perto0) / (perto0 - longe) * e[2] + (w ? 2 * longe * perto0 / (perto0 - longe) : 0), -e[2]];
      const VP = new Float32Array([...col([1, 0, 0]), ...col([0, cs, sn]), ...col([0, -sn, cs]), ...col(ver(0, 0, 0), 1)]);

      const q = prog / PASSO, t = q - Math.floor(q), v = Math.min(prog, 1), tw = suave.tw * TAU / 360, n = suave.n, R = raios(suave);
      const k = fundura(n) * suave.dobra, ph = t * TAU + tw * v, lado = TAU / n, rb = borda(folha(R, n, k, v), ph - lado * Math.round(ph / lado)) - .006;
      const an = t * TAU + giro, c = cabeca;
      bico[0] = rb * Math.cos(an) * c + .5 * (1 - c); bico[1] = v * H + (1 - c) * 2.4; bico[2] = rb * Math.sin(an) * c;
      const comum = { uVP: VP, uF: R, uG: [n, tw, H, .0126], uK: [k, giro], uQ: [modo === 'previa' ? 0 : q, PASSO], uOlho: olho, uBico: bico, uCalor: modo === 'imprimindo' ? c : c * c * .6,
        uCorA: corA, uCorB: corB, uOnda: onda, uCheio: cheio, uT: 0, uE: 1, uFan: 0, uCorte: [-1, 0], uPos: [0, 0, 0], uVis: 1, uForca: 1 };

      g.viewport(0, 0, tela.width, tela.height);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex);
      g.blendFunc(...NORMAL); g.disable(g.CULL_FACE);
      usar(g, P.metal, comum, { uCalor: 0 }); g.bindVertexArray(mBei); g.drawArrays(g.TRIANGLES, 0, beira.length / 7);
      g.depthMask(false);
      usar(g, P.chao, comum); g.bindVertexArray(chao); g.drawElements(g.TRIANGLES, mi.length, g.UNSIGNED_SHORT, 0);
      const solido = modo !== 'previa';
      g.enable(g.CULL_FACE);
      if (solido && !leve) {
        g.disable(g.DEPTH_TEST); g.blendFunc(...CLARO); g.frontFace(g.CW);
        usar(g, P.vaso, comum, { uE: -1 }); g.bindVertexArray(vaso); g.drawElementsInstanced(g.TRIANGLES, soParede, g.UNSIGNED_SHORT, 0, n);
        g.blendFunc(...NORMAL); g.enable(g.DEPTH_TEST);
      }
      g.depthMask(true); g.frontFace(g.CCW);
      const vis = Math.min(1, c * 1.5);
      g.disable(g.CULL_FACE);
      if (c > .01) { usar(g, P.metal, comum, { uPos: [0, bico[1], bico[2]], uVis: vis, uCorte: [1.95, .7] }); g.bindVertexArray(mBar); g.drawArrays(g.TRIANGLES, 0, barra.length / 7); }
      g.enable(g.CULL_FACE);
      if (solido) { usar(g, P.vaso, comum); g.bindVertexArray(vaso); g.drawElementsInstanced(g.TRIANGLES, idx.length, g.UNSIGNED_SHORT, 0, n); }
      g.disable(g.CULL_FACE);
      if (modo !== 'pronto') {
        g.depthMask(false); g.blendFunc(...CLARO);
        usar(g, P.fan, comum, { uFan: 1, uForca: (modo === 'previa' ? .78 : .30) * luz }); g.bindVertexArray(fan); g.drawElementsInstanced(g.TRIANGLES, soParede, g.UNSIGNED_SHORT, 0, n);
        g.depthMask(true);
      }
      g.blendFunc(...NORMAL);
      if (c > .01) { usar(g, P.metal, comum, { uPos: bico, uVis: vis }); g.bindVertexArray(mCab); g.drawArrays(g.TRIANGLES, 0, cab.length / 7); }

      if (modo === 'previa') { // a medida da altura, ao lado da prévia
        let l = 0;
        for (let i = 0; i <= 20; i++) l = Math.max(l, raio(R, i / 20));
        const lugar = y => { const e = ver(l + .16, y, 0); return [(f / prop * e[0] / -e[2] * .5 + .5) * larg + tela.offsetLeft, (.5 - (f * e[1] / -e[2] + oy) * .5) * alt + tela.offsetTop]; };
        const cima = lugar(H), baixo = lugar(0);
        cota.style.transform = 'translate(' + cima[0].toFixed(1) + 'px,' + cima[1].toFixed(1) + 'px)';
        cota.style.height = (baixo[1] - cima[1]).toFixed(1) + 'px';
        cota.firstElementChild.textContent = quer.h + ' cm';
      }
      return mexe || solta;
    };

    acorda = animar(tela, quadro, leve);
    arrastar(tela, (dx, dy) => { giro -= dx * .009; sobe = limita(sobe + dy * .004, .05, .8); folga = 6; acorda(); }, p => { solta = p; acorda(); });
    /* usado por fonte/ferramentas/vaso/fotos.py para fazer as imagens paradas */
    raiz.pose = (novoModo, p, g2, s2) => { fase(novoModo); prog = p; giro = g2; sobe = s2 === undefined ? sobe : s2; cabeca = novoModo === 'imprimindo' ? 1 : 0; cheio = novoModo === 'previa' ? 0 : 1; onda = 2; luz = 1; folga = 0; suave.dobra = 1; quadro(.0001, { larg: tela.clientWidth, alt: tela.clientHeight }); };
    raiz.classList.add('viva');
    acorda();
  };

  /* Sem placa de vídeo: fica a foto parada do vaso, e o desenho só liga se a pessoa mexer */
  const parado = () => {
    if (acha('.palco__parado')) return;
    const i = new Image();
    i.className = 'palco__parado'; i.alt = ''; i.decoding = 'async'; i.src = dados.parado;
    alvo.appendChild(i);
  };
  const ligar = aceitaLento => {
    if (desenha) return;
    const g = abrirGL(tela, false) || (aceitaLento && abrirGL(tela, true));
    if (!g) return parado();
    const leve = !!aceitaLento;
    desenha = true;
    tela.addEventListener('webglcontextlost', e => e.preventDefault(), { once: true });
    tela.addEventListener('webglcontextrestored', () => montar(g, leve).catch(parado), { once: true });
    montar(g, leve).then(() => { const p = acha('.palco__parado'); if (p) p.remove(); }, e => { console.warn(e); parado(); });
  };

  CAMPOS.forEach(c => { quer[c] = +form.elements[c].value; });
  if (!dados.link || !doLink()) mostra();
  imprime();
  requestAnimationFrame(() => setTimeout(() => ligar(false), 0));
}
})();
