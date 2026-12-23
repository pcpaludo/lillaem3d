{
const $ = id => document.getElementById(id);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FONE = '5566992096109';
const zap = msg => 'https://wa.me/' + FONE + '?text=' + encodeURIComponent(msg);
document.querySelectorAll('.zap').forEach(a => a.href = zap(a.dataset.msg || 'Olá! Vim pelo site da Lilla em 3D.'));

const CORES = [
  ['Lilás', '#A98AC8'], ['Branco', '#EDEAE6'], ['Preto', '#232024'], ['Vermelho', '#C4202B'], ['Amarelo', '#F2B616'],
  ['Laranja', '#EE6A1F'], ['Rosa', '#E58FB0'], ['Azul', '#2F62C9'], ['Verde', '#2F8F5B']
];
const rgb = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const pinta = (caixa, grupo, marcada, muda) => {
  $(caixa).innerHTML = CORES.map(([n, c], i) => `<label title="${n}"><input type="radio" name="${grupo}" id="${grupo}-${i}" value="${i}" aria-label="${n}" ${i === marcada ? 'checked' : ''}><i style="--c:${c}"></i></label>`).join('');
  $(caixa).addEventListener('change', e => muda(+e.target.value));
};

/* ---------- utilidades de WebGL ---------- */
const gl2 = c => c.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
const programa = (g, vs, fs) => {
  const p = g.createProgram();
  [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(([t, s]) => {
    const sh = g.createShader(t);
    g.shaderSource(sh, '#version 300 es\nprecision highp float;\n' + s);
    g.compileShader(sh);
    if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(sh));
    g.attachShader(p, sh);
  });
  g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
  const u = {};
  for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name] = g.getUniformLocation(p, a.name); }
  return { p, u };
};
const vivo = (el, desenha) => { // só anima enquanto aparece na tela
  let ve = false, ant = 0, pedido = 0;
  const passo = t => { pedido = 0; if (!ve) return; const dt = Math.min((t - ant) / 1000 || .016, .05); ant = t; if (desenha(dt, t / 1000)) acorda(); };
  const acorda = () => { if (!pedido && ve) pedido = requestAnimationFrame(passo); };
  new IntersectionObserver(e => { ve = e[0].isIntersecting; ant = performance.now(); acorda(); }).observe(el);
  addEventListener('resize', acorda);
  return acorda;
};
const ajusta = (c, g) => {
  const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  g.viewport(0, 0, w, h);
  return r;
};

/* ---------- 1. o vaso ---------- */
const LUZ = `
vec3 estudio(vec3 r){
  float a=atan(r.x,r.z),y=r.y;
  vec3 c=mix(vec3(.05,.012,.03),vec3(.34,.22,.40),smoothstep(-.35,.95,y));
  c+=vec3(1.9,1.75,1.85)*smoothstep(.46,.26,abs(a+.85))*smoothstep(-.45,-.05,y)*smoothstep(.98,.7,y);
  c+=vec3(1.15,.75,1.35)*smoothstep(.22,.06,abs(a-1.55))*smoothstep(-.5,-.1,y)*smoothstep(.98,.75,y);
  c+=vec3(.9)*smoothstep(.72,.95,y);
  return c;
}
vec3 filme(vec3 x){x*=.92;return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}`;

const FORMA = `
const float TAU=6.2831853,PI=3.14159265;
uniform float uN,uTw,uB,uM,uH;
float perfil(float v){return .335+uB*.30*sin(PI*pow(v,.78))-.075*smoothstep(.45,.84,v)+uM*.25*smoothstep(.70,1.,v)*v;}
float petala(float ph){return 1.+.40*(pow(abs(cos(ph*uN*.5)),.72)-.62);}
vec3 ponto(float t,float v,float s){float ph=t*TAU,th=ph-uTw*v,r=perfil(v)*petala(ph)*s;return vec3(r*cos(th),v*uH,r*sin(th));}`;

const palco = $('palco'), cena = $('cena'), alvo = $('alvo'), cota = $('cota');
const peca = { n: 4, tw: 100, b: 50, m: 55, h: 20, cor: 0 };
const VOLTAS = 38, TEMPO = 12.5;
let modo = 'imprimindo', prog = 0, giro = -.5, sobe = .235, vel = .22, cheia = 0, corA = rgb(CORES[0][1]), corB = corA, onda = 2, cabeca = 0, acorda = () => {};
const suave = { n: 4, tw: 100, b: 50, m: 55, h: 20 };

const diz = t => { if ($('estado').textContent !== t) $('estado').textContent = t; };
const camadas = () => peca.h * 50; // 0,2 mm por camada
const fase = novo => {
  modo = novo;
  document.querySelector('.abre').classList.toggle('ve', novo === 'previa');
  $('ok').hidden = novo === 'pronto'; $('pedir').hidden = $('denovo').hidden = novo !== 'pronto';
  $('ok').setAttribute('aria-disabled', novo === 'imprimindo');
  $('ok').textContent = novo === 'imprimindo' ? 'Imprimindo' : 'Dar o ok e imprimir';
  if (novo === 'previa') diz('Esta é a prévia. Gostou? Dê o ok e ela imprime.');
  if (novo === 'pronto') {
    diz('Pronto. Aqui foram segundos, na impressora são algumas horas.');
    $('pedir').href = zap(`Olá! Inventei um vaso no site da Lilla em 3D: ${peca.n} pétalas, torção de ${peca.tw}°, barriga ${peca.b}, boca ${peca.m}, ${peca.h} cm de altura, cor ${CORES[peca.cor][0].toLowerCase()}. Quanto fica?`);
  }
  acorda();
};
const imprime = () => { prog = 0; if (calmo) { prog = 1.05; fase('pronto'); } else fase('imprimindo'); };

[['n', v => v], ['tw', v => v + '°'], ['b', v => v], ['m', v => v], ['h', v => v + ' cm']].forEach(([k, f]) =>
  $('f-' + k).addEventListener('input', e => { peca[k] = +e.target.value; $('o-' + k).textContent = f(peca[k]); fase('previa'); }));
pinta('cores', 'corvaso', 0, i => { corA = corB.slice(); peca.cor = i; corB = rgb(CORES[i][1]); onda = calmo ? 2 : 0; if (modo === 'pronto') fase('pronto'); acorda(); });
$('ok').addEventListener('click', () => { if (modo !== 'imprimindo') imprime(); });
$('denovo').addEventListener('click', imprime);
$('mesa').addEventListener('submit', e => e.preventDefault());

const montaVaso = () => {
  const g = gl2(palco);
  if (!g) throw Error('sem webgl2');
  // malha: as dobras entre as pétalas caem sempre em cima de um vértice, para não serrilhar
  const NV = 170, NTmax = 270, base = (NV + 1) * (NTmax + 1);
  const malha = n => {
    const NT = 2 * n * Math.floor(NTmax / (2 * n)), pts = new Float32Array((base + 2 * (NTmax + 1)) * 3), idx = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NT; i++) pts.set([i / NT, j / NV, 1], (j * (NTmax + 1) + i) * 3);
    for (let j = 0; j < NV; j++) for (let i = 0; i < NT; i++) { const a = j * (NTmax + 1) + i, b = a + NTmax + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const nParede = idx.length;
    for (let i = 0; i <= NT; i++) pts.set([i / NT, .004, 0, i / NT, .004, 1], (base + i * 2) * 3);
    for (let i = 0; i < NT; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 3); }
    return { pts, idx, nParede };
  };

  const vaso = programa(g, FORMA + `
    in vec3 a;uniform mat4 uVP;uniform float uGiro,uEspelho;out vec3 vP,vN;out vec2 vTV;out float vFundo;
    void main(){
      vec3 p=ponto(a.x,a.y,a.z),q=ponto(a.x+.0012,a.y,1.),q0=ponto(a.x-.0012,a.y,1.),w=ponto(a.x,min(a.y+.004,1.),1.),w0=ponto(a.x,a.y-.004,1.);
      vec3 n=normalize(cross(w-w0,q-q0));if(a.z<1.||gl_VertexID>=${base})n=vec3(0,1,0);
      float c=cos(uGiro),s=sin(uGiro);mat3 R=mat3(c,0,-s,0,1,0,s,0,c);
      p=R*p;n=R*n;p.y*=uEspelho;n.y*=uEspelho;
      vP=p;vN=n;vTV=vec2(a.x-uTw*a.y/TAU,a.y);vFundo=gl_VertexID>=${base}?1.:0.;gl_Position=uVP*vec4(p,1.);
    }`, LUZ + `
    in vec3 vP,vN;in vec2 vTV;in float vFundo;out vec4 o;
    uniform vec3 uOlho,uCorA,uCorB,uBico;uniform float uProg,uPasso,uOnda,uLinhas,uEspelho,uCalor,uH2;
    void main(){
      float q=uProg/uPasso,t=fract(vTV.x),pousa=uPasso*(floor(q-t)+t);
      if(vTV.y>pousa+.0005)discard;
      vec3 V=normalize(uOlho-vP),N=normalize(vN);
      float dentro=0.;if(dot(N,V)<0.){N=-N;dentro=1.;}
      float ph=vTV.y*uLinhas,aa=fwidth(ph),on=sin(ph*6.2831853),forca=clamp(1.-aa*1.7,0.,1.)*(1.-vFundo);
      N=normalize(N+vec3(0,on*.34*forca*uEspelho,0));
      vec3 cor=mix(uCorB,uCorA,smoothstep(uOnda-.012,uOnda+.012,vTV.y));
      vec3 K=normalize(vec3(-.62,.62,.66)),F=normalize(vec3(.95,.25,.15));
      float d=clamp(dot(N,K)*.62+.38,0.,1.);d*=d;
      vec3 c=cor*(d*1.85+vec3(.16,.10,.20)*(.5+.5*N.y)+vec3(.55,.36,.70)*pow(clamp(dot(N,F),0.,1.),1.5)*.55);
      float fr=.045+.75*pow(1.-clamp(dot(N,V),0.,1.),4.);
      c+=estudio(reflect(-V,N))*fr*(.9+.25*forca*on)*(1.-.75*dentro);
      c*=mix(1.,.80+.20*on,forca*.75);
      c*=mix(1.,.20+.55*vTV.y,dentro);
      c*=.42+.58*smoothstep(-.02,.24,vTV.y*uH2);
      float idade=q-vTV.y/uPasso,quente=exp(-idade*.85)*uCalor;
      c=mix(c,vec3(1.9,.52,.13),quente*.88);
      vec3 L=uBico-vP;c+=cor*vec3(1.6,.55,.2)*uCalor*.05/(.02+dot(L,L)*3.2);
      if(uEspelho<0.){float f=.34*exp(vP.y*3.4);o=vec4(filme(c)*f,f);}else o=vec4(filme(c),1.);
    }`);
  const fantasma = programa(g, FORMA + `
    in vec3 a;uniform mat4 uVP;uniform float uGiro;out vec3 vP,vN;out vec2 vTV;out float vA;
    void main(){
      vec3 p=ponto(a.x,a.y,a.z),q=ponto(a.x+.0012,a.y,1.),q0=ponto(a.x-.0012,a.y,1.),w=ponto(a.x,min(a.y+.004,1.),1.),w0=ponto(a.x,a.y-.004,1.);
      float c=cos(uGiro),s=sin(uGiro);mat3 R=mat3(c,0,-s,0,1,0,s,0,c);
      vP=R*p;vN=R*normalize(cross(w-w0,q-q0));vTV=vec2(a.x,a.y);vA=a.x-uTw*a.y/TAU;gl_Position=uVP*vec4(vP,1.);
    }`, `
    in vec3 vP,vN;in vec2 vTV;in float vA;out vec4 o;uniform vec3 uOlho;uniform float uProg,uPasso,uForca,uCm;
    float linha(float x,float w){float f=abs(fract(x-.5)-.5)/fwidth(x);return 1.-smoothstep(w-.5,w+.5,f);}
    void main(){
      float q=uProg/uPasso,t=fract(vA);if(vTV.y<uPasso*(floor(q-t)+t))discard;
      float b=pow(1.-abs(dot(normalize(vN),normalize(uOlho-vP))),1.7);
      float l=max(linha(vTV.y*uCm,.7)*.34,linha(vTV.x*36.,.6)*.16);
      o=vec4((vec3(.80,.70,.93)*(b*.62+l+.035))*uForca,0.);
    }`);
  const mesa = programa(g, FORMA + `
    in vec2 a;uniform mat4 uVP;out vec2 vX;void main(){vX=a*2.6;gl_Position=uVP*vec4(vX.x,0.,vX.y,1.);}`, FORMA.replace('uniform float uN,uTw,uB,uM,uH;', 'uniform float uN,uTw,uB,uM,uH,uGiro,uCheio,uCalor;uniform vec3 uBico;') + `
    in vec2 vX;out vec4 o;
    float ln(float x){float f=abs(fract(x-.5)-.5)/fwidth(x);return 1.-smoothstep(.2,1.2,f);}
    void main(){
      float L=1.18,R=.14;vec2 d=abs(vX)-L+R;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-R,w=fwidth(sd);
      float dentro=smoothstep(w,-w,sd);
      vec3 c=vec3(.185,.052,.115)*(1.15-.32*length(vX));
      c+=vec3(.30,.18,.32)*max(ln(vX.x*4.),ln(vX.y*4.))*.16;
      c+=vec3(.42,.26,.44)*smoothstep(.03,.0,abs(sd+.018))*.5;
      vec2 s=vX-vec2(.16,-.12)*.6;float th=atan(s.y,s.x)+uGiro,r=length(s),rr=perfil(.03)*petala(th);
      float som=smoothstep(rr+.62,rr-.12,r)*.72*uCheio;
      vec2 s2=vX;float r2=length(s2),rb=perfil(.0)*petala(atan(s2.y,s2.x)+uGiro);som=max(som,smoothstep(rb+.13,rb-.04,r2)*.93*uCheio);
      c*=1.-som;
      vec2 q=vX-uBico.xz;c+=vec3(1.,.34,.10)*uCalor*.055/(.05+dot(q,q)*2.+uBico.y*uBico.y*5.);
      float a=dentro*.90;o=vec4(pow(c,vec3(1./2.2))*a,a);
    }`);
  const metal = programa(g, `
    in vec3 a;in vec3 n;in float m;uniform mat4 uVP;uniform vec3 uT;out vec3 vP,vN;flat out float vM;
    void main(){vP=a+uT;vN=n;vM=m;gl_Position=uVP*vec4(vP,1.);}`, LUZ + `
    in vec3 vP,vN;flat in float vM;out vec4 o;uniform vec3 uOlho,uT,uCorte;uniform float uCalor,uVis;
    void main(){
      vec3 N=normalize(vN),V=normalize(uOlho-vP),c;float d=clamp(dot(N,normalize(vec3(-.6,.65,.6)))*.6+.4,0.,1.),f;
      if(vM<.5){c=vec3(.95,.60,.20);f=.75;}else if(vM<1.5){c=vec3(.18,.075,.125);f=.12;}else if(vM<2.5){c=vec3(.60,.46,.72);f=.10;}else{c=vec3(.05,.015,.03);f=.12;}
      c=c*(d*1.15+.10)+estudio(reflect(-V,N))*f*(vM<.5?c*1.4:vec3(1.))*.9;
      c+=vec3(1.,.36,.10)*uCalor*exp(-(vP.y-uT.y)*13.)*(vM<.5?1.1:.35);
      float some=uVis*mix(1.,smoothstep(uCorte.x,uCorte.y,vP.x),step(.5,uCorte.z));
      o=vec4(filme(c)*some,some);
    }`);

  const vao = (prog, dados, tam, attrs, indices) => {
    const v = g.createVertexArray(); g.bindVertexArray(v);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(dados), g.STATIC_DRAW);
    attrs.forEach(([nome, n, de]) => { const l = g.getAttribLocation(prog.p, nome); if (l < 0) return; g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, tam * 4, de * 4); });
    if (indices) { g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), g.STATIC_DRAW); }
    return v;
  };
  const prontas = {}, formaDe = n => prontas[n] || (prontas[n] = (m => ({ vaso: vao(vaso, m.pts, 3, [['a', 3, 0]], m.idx), fan: vao(fantasma, m.pts, 3, [['a', 3, 0]], m.idx), nParede: m.nParede, total: m.idx.length }))(malha(n)));
  const vMesa = vao(mesa, [-1, -1, 1, -1, -1, 1, 1, 1], 2, [['a', 2, 0]]);

  // cabeçote e barra
  const tri = (saida, a, b, c, n, m) => [a, b, c].forEach((p, i) => saida.push(...p, ...(Array.isArray(n[0]) ? n[i] : n), m));
  const caixa = (s, x, y, z, w, h, d, m) => {
    const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2];
    [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(([e, u, v]) => [0, 1].forEach(l => {
      const P = (i, j) => { const p = []; p[e] = [X, Y, Z][e][l]; p[u] = [X, Y, Z][u][i]; p[v] = [X, Y, Z][v][j]; return p; }, n = [0, 0, 0]; n[e] = l ? 1 : -1;
      tri(s, P(0, 0), P(1, 0), P(1, 1), n, m); tri(s, P(0, 0), P(1, 1), P(0, 1), n, m);
    }));
  };
  const torno = (s, perfil, m, seg = 40, cx = 0, cz = 0) => {
    for (let k = 0; k < perfil.length - 1; k++) {
      const [r0, y0] = perfil[k], [r1, y1] = perfil[k + 1], L = Math.hypot(y1 - y0, r1 - r0) || 1, nr = (y1 - y0) / L, ny = (r0 - r1) / L;
      for (let i = 0; i < seg; i++) {
        const A = i / seg * 6.28318, B = (i + 1) / seg * 6.28318, p = (r, y, t) => [cx + r * Math.cos(t), y, cz + r * Math.sin(t)], n = t => [nr * Math.cos(t), ny, nr * Math.sin(t)];
        tri(s, p(r0, y0, A), p(r1, y1, A), p(r1, y1, B), [n(A), n(A), n(B)], m); tri(s, p(r0, y0, A), p(r1, y1, B), p(r0, y0, B), [n(A), n(B), n(B)], m);
      }
    }
  };
  const cab = [], barra = [];
  torno(cab, [[.012, 0], [.022, .004], [.062, .055], [.062, .062]], 0);
  torno(cab, [[.078, .062], [.078, .10], [0, .10]], 0, 6);
  caixa(cab, 0, .135, 0, .19, .07, .15, 1);
  caixa(cab, 0, .37, -.03, .37, .40, .27, 2);
  caixa(cab, 0, .60, -.03, .30, .06, .22, 1);
  for (let i = 0; i < 5; i++) caixa(cab, 0, .235 + i * .034, .107, .22, .013, .012, 3);
  caixa(barra, 0, .43, -.24, 16, .095, .10, 1);
  caixa(barra, 0, .455, -.185, 16, .012, .02, 2);
  const at = [['a', 3, 0], ['n', 3, 3], ['m', 1, 6]], vCab = vao(metal, cab, 7, at), vBar = vao(metal, barra, 7, at);

  const perfilJS = v => .335 + suave.b / 100 * .30 * Math.sin(Math.PI * Math.pow(v, .78)) - .075 * ss(.45, .84, v) + suave.m / 100 * .25 * ss(.7, 1, v) * v;
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const petJS = ph => 1 + .40 * (Math.pow(Math.abs(Math.cos(ph * suave.n * .5)), .72) - .62);

  g.enable(g.DEPTH_TEST); g.clearColor(0, 0, 0, 0);
  const bico = [0, 3, 0];

  acorda = vivo(palco, dt => {
    const r = ajusta(palco, g), a = alvo.getBoundingClientRect();
    if (r.width < 2) return false;
    // forma muda macio até o valor escolhido
    let mexe = false;
    for (const k in suave) { const alvoV = peca[k]; if (k === 'n') { suave.n = alvoV; continue; } const d = alvoV - suave[k]; if (Math.abs(d) > .01) { suave[k] += d * (calmo ? 1 : 1 - Math.exp(-dt * 11)); mexe = true; } }
    if (modo === 'imprimindo') {
      prog += dt / TEMPO * (1 + 1 / VOLTAS);
      $('ok').style.setProperty('--p', Math.min(100, prog * 100).toFixed(1) + '%');
      $('ok').textContent = `Camada ${Math.min(camadas(), Math.ceil(prog * camadas()))} de ${camadas()}`;
      if (prog >= 1 + 1 / VOLTAS) fase('pronto');
    }
    if (onda < 1.05) onda += dt * .95;
    if (!solta) { giro += vel * dt * (calmo ? 0 : modo === 'imprimindo' ? .55 : 1); }
    const alvoCab = modo === 'imprimindo' ? 1 : 0; cabeca += (alvoCab - cabeca) * (1 - Math.exp(-dt * (alvoCab ? 9 : 2.2)));
    cheia += ((modo === 'previa' ? 0 : 1) - cheia) * (1 - Math.exp(-dt * 9)); if (calmo) cheia = modo === 'previa' ? 0 : 1;

    const H = suave.h / 18 * 1.16, D = 6.4, W = r.width, HH = r.height;
    const px = Math.min(a.height / 2.02, a.width / 1.72), f = px * 2 * D / HH, asp = W / HH;
    const ox = ((a.left + a.width / 2 - r.left) / W) * 2 - 1, oy = 1 - ((a.top + a.height / 2 - r.top) / HH) * 2, meio = .80;
    const cs = Math.cos(sobe), sn = Math.sin(sobe), olho = [0, meio + D * sn, D * cs], n = .5, F = 30;
    // vista inclinada + projeção deslocada até o lugar do vaso
    const V = [1, 0, 0, 0, cs, -sn, 0, sn, cs], P = (x, y, z) => { const X = x - olho[0], Y = y - olho[1], Z = z - olho[2]; return [X, V[4] * Y + V[5] * Z, sn * Y + cs * Z]; };
    const col = (x, y, z, w) => { const e = w ? P(x, y, z) : [x, cs * y - sn * z, sn * y + cs * z]; return [f / asp * e[0] - ox * e[2], f * e[1] - oy * e[2], (F + n) / (n - F) * e[2] + (w ? 2 * F * n / (n - F) : 0), -e[2]]; };
    const VP = new Float32Array([...col(1, 0, 0, 0), ...col(0, 1, 0, 0), ...col(0, 0, 1, 0), ...col(0, 0, 0, 1)]);
    const tela = (x, y, z) => { const q = [0, 1, 2, 3].map(i => VP[i] * x + VP[4 + i] * y + VP[8 + i] * z + VP[12 + i]); return [(q[0] / q[3] * .5 + .5) * W, (.5 - q[1] / q[3] * .5) * HH]; };

    const passo = 1 / VOLTAS, q = prog / passo, t = q - Math.floor(q), v = Math.min(prog, 1), th = t * 6.2831853, tw = suave.tw / 57.29578;
    const rr = perfilJS(v) * petJS(th + tw * v), an = th - giro, bx = rr * Math.cos(an), bz = rr * Math.sin(an), k = cabeca;
    bico[0] = bx * k + .55 * (1 - k); bico[1] = v * H + (1 - k) * 2.6; bico[2] = bz * k;
    const calor = modo === 'imprimindo' ? 1 : k * k;

    const forma = formaDe(suave.n);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const usa = p => { g.useProgram(p.p); const u = p.u, s = (nm, val) => u[nm] && g.uniform1f(u[nm], val);
      u.uVP && g.uniformMatrix4fv(u.uVP, false, VP); s('uN', suave.n); s('uTw', tw); s('uB', suave.b / 100); s('uM', suave.m / 100); s('uH', H); s('uH2', H); s('uGiro', giro); s('uProg', modo === 'previa' ? -1 : prog); s('uPasso', passo); s('uCalor', calor);
      u.uOlho && g.uniform3fv(u.uOlho, olho); u.uBico && g.uniform3fv(u.uBico, bico); return s; };
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    let s;
    if (modo !== 'previa') { // reflexo na mesa
      s = usa(vaso); s('uEspelho', -1); s('uLinhas', suave.h * 6); s('uOnda', onda); g.uniform3fv(vaso.u.uCorA, corA); g.uniform3fv(vaso.u.uCorB, corB);
      g.bindVertexArray(forma.vaso); g.drawElements(g.TRIANGLES, forma.nParede, g.UNSIGNED_SHORT, 0); g.clear(g.DEPTH_BUFFER_BIT);
    }
    g.depthMask(false); s = usa(mesa); s('uCheio', cheia * Math.min(1, .35 + prog * 3)); g.bindVertexArray(vMesa); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.depthMask(true);
    if (cabeca > .01) { s = usa(metal); s('uVis', Math.min(1, cabeca * 1.4)); g.uniform3f(metal.u.uT, 0, bico[1], bico[2]); const largo = W > 820; g.uniform3f(metal.u.uCorte, largo ? -2.3 : -9, largo ? -.9 : -8, 1); g.bindVertexArray(vBar); g.drawArrays(g.TRIANGLES, 0, barra.length / 7); }
    if (modo !== 'previa') {
      s = usa(vaso); s('uEspelho', 1); s('uLinhas', suave.h * 6); s('uOnda', onda); g.uniform3fv(vaso.u.uCorA, corA); g.uniform3fv(vaso.u.uCorB, corB);
      g.bindVertexArray(forma.vaso); g.drawElements(g.TRIANGLES, forma.total, g.UNSIGNED_SHORT, 0);
    }
    if (cabeca > .01) { s = usa(metal); s('uVis', Math.min(1, cabeca * 1.4)); g.uniform3fv(metal.u.uT, bico); g.uniform3f(metal.u.uCorte, 0, 1, 0); g.bindVertexArray(vCab); g.drawArrays(g.TRIANGLES, 0, cab.length / 7); }
    if (modo !== 'pronto') {
      g.depthMask(false); g.blendFunc(g.ONE, g.ONE); s = usa(fantasma); s('uForca', modo === 'previa' ? .66 : .24); s('uCm', suave.h);
      g.bindVertexArray(forma.fan); g.drawElements(g.TRIANGLES, forma.nParede, g.UNSIGNED_SHORT, 0); g.depthMask(true);
    }
    if (modo === 'previa') { // cota da altura
      let maior = 0; for (let i = 0; i <= 20; i++) maior = Math.max(maior, perfilJS(i / 20)); maior = maior * 1.16 + .12;
      const c0 = tela(maior, 0, 0), c1 = tela(maior, H, 0);
      cota.style.transform = `translate(${c1[0]}px,${c1[1]}px)`; cota.style.height = c0[1] - c1[1] + 'px'; cota.firstChild.textContent = peca.h + ' cm';
    }
    return !calmo || mexe || solta || Math.abs(alvoCab - cabeca) > .01;
  });

  let solta = null;
  palco.addEventListener('pointerdown', e => { solta = [e.clientX, e.clientY]; palco.setPointerCapture(e.pointerId); acorda(); });
  palco.addEventListener('pointermove', e => { if (!solta) return; giro -= (e.clientX - solta[0]) * .009; sobe = Math.min(.85, Math.max(.04, sobe + (e.clientY - solta[1]) * .004)); solta = [e.clientX, e.clientY]; acorda(); });
  ['pointerup', 'pointercancel'].forEach(n => palco.addEventListener(n, () => solta = null));
  palco.addEventListener('webglcontextlost', e => e.preventDefault());
  palco.addEventListener('webglcontextrestored', () => location.reload());
};

/* ---------- 2. o chaveiro com nome: camadas de verdade, uma sobre a outra ---------- */
const placa = $('placa');
const chav = { nome: 'Lilla', base: 2, letra: 1 };
let acordaPlaca = () => {}, novoNome = () => {};
const pedeChaveiro = () => {
  const n = chav.nome.trim();
  $('quero').href = zap(`Olá! Quero um chaveiro ${n ? `com o nome "${n}"` : 'personalizado'}, base ${CORES[chav.base][0].toLowerCase()} e letras na cor ${CORES[chav.letra][0].toLowerCase()}. Quanto fica?`);
};
pinta('cbase', 'corbase', chav.base, i => { chav.base = i; pedeChaveiro(); acordaPlaca(); });
pinta('cletra', 'corletra', chav.letra, i => { chav.letra = i; pedeChaveiro(); acordaPlaca(); });
$('nome').addEventListener('input', e => { chav.nome = e.target.value; pedeChaveiro(); novoNome(); });
$('fnome').addEventListener('submit', e => e.preventDefault());
pedeChaveiro();

const montaPlaca = () => {
  const g = gl2(placa);
  if (!g) throw Error('sem webgl2');
  const NB = 30, NL = 18, ALT = 24, EB = 3, EL = 2;
  const p = programa(g, `
    in vec2 a;uniform mat4 uM;uniform vec2 uTam;uniform float uSombra;out vec2 vX;flat out float vI;
    void main(){float i=float(gl_InstanceID);vI=i;float z=i<${NB}.?(i+1.)/${NB}.*${EB}.:${EB}.+(i-${NB}.+1.)/${NL}.*${EL}.;
      vX=a*(uTam*.5+vec2(uSombra>.5?16.:1.));gl_Position=uM*vec4(vX,uSombra>.5?-3.:z,1.);}`, LUZ + `
    in vec2 vX;flat in float vI;out vec4 o;uniform vec2 uTam;uniform sampler2D uT;uniform vec3 uCB,uCL,uV;uniform float uAte,uSombra;
    float cx(vec2 q){vec2 b=uTam*.5,d=abs(q)-b+5.5;return length(max(d,0.))+min(max(d.x,d.y),0.)-5.5;}
    float sb(vec2 q){return max(cx(q),2.6-length(q-vec2(-uTam.x*.5+6.6,0)));}
    float tx(vec2 q){vec2 u=q/uTam+.5;return (u.x<0.||u.x>1.||u.y<0.||u.y>1.)?0.:texture(uT,vec2(u.x,1.-u.y)).r;}
    void main(){
      if(uSombra>.5){float d=cx(vX-vec2(2.2,-3.4));float s=smoothstep(10.,-7.,d)*.40;o=vec4(vec3(.17,.05,.12)*s,s);return;}
      float inteira=floor(uAte),i=vI;if(i>inteira)discard;
      if(i==inteira&&(vX.x/uTam.x+.5)>fract(uAte))discard;
      bool L=i>=${NB}.;float d,e=.12;vec2 gr;
      if(L){float m=tx(vX);d=.5-m;gr=-vec2(tx(vX+vec2(e,0))-tx(vX-vec2(e,0)),tx(vX+vec2(0,e))-tx(vX-vec2(0,e)));}
      else{d=sb(vX);gr=vec2(sb(vX+vec2(e,0))-sb(vX-vec2(e,0)),sb(vX+vec2(0,e))-sb(vX-vec2(0,e)));}
      float al=clamp(.5-d/max(fwidth(d),1e-4),0.,1.);if(al<.01)discard;
      bool topo=L?i==${NB + NL - 1}.:i==${NB - 1}.;
      if(i>=inteira-1.)topo=true;
      vec3 cor=L?uCL:uCB,N;
      if(topo){float r=(vX.x+(L?-1.:1.)*vX.y)*2.1,q=fwidth(r);N=normalize(vec3(vec2(1.,L?-1.:1.)*sin(r*6.2831853)*.13*clamp(1.-q*1.5,0.,1.),1.));}
      else{float on=mod(i,2.);N=normalize(vec3(gr/max(length(gr),1e-4),on>.5?.42:-.10));}
      float dif=clamp(dot(N,normalize(vec3(-.45,.62,.85)))*.62+.38,0.,1.);dif*=dif;
      float oc=1.;
      if(!L&&topo){float s=0.;for(int k=1;k<=4;k++)s=max(s,smoothstep(.35,.65,tx(vX-vec2(.42,-.55)*float(k)*.62)));oc=mix(1.,.42,s);}
      if(!topo)oc=.80;
      vec3 c=cor*(dif*1.7*oc+vec3(.17,.13,.20)*oc);
      vec3 R=reflect(-uV,N);c+=estudio(normalize(vec3(R.x,R.z*.55+R.y*.6,R.z*.5+.2)))*(.05+.35*pow(1.-clamp(dot(N,uV),0.,1.),4.))*oc;
      float q=i-inteira;if(uAte<${NB + NL}.&&q>-2.)c=mix(c,vec3(1.9,.52,.13),.75*exp(-abs(vX.x/uTam.x+.5-fract(uAte))*5.)*(q==0.?1.:.4));
      o=vec4(filme(c)*al,al);
    }`);
  const v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
  const l = g.getAttribLocation(p.p, 'a'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  const tex = g.createTexture(), papel = document.createElement('canvas'), ctx = papel.getContext('2d', { willReadFrequently: true });
  let larg = 60, ate = 0, ix = -.30, iy = -.62, sx = ix, sy = iy, pega = null, T = 0;
  novoNome = () => {
    const txt = chav.nome.trim() || ' ', px = 256, fonte = `600 ${px * .66}px Fraunces,Georgia,serif`;
    ctx.font = fonte;
    const m = ctx.measureText(txt), mm = ALT / px, tw = m.width * mm;
    larg = Math.max(38, tw + 13 + 8);
    papel.width = Math.min(2048, Math.round(larg / mm)); papel.height = px;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, papel.width, px); ctx.filter = 'blur(1.6px)'; ctx.fillStyle = '#fff'; ctx.font = fonte; ctx.textBaseline = 'alphabetic';
    ctx.fillText(txt, 13 / mm + (papel.width - 13 / mm - 8 / mm - m.width) / 2, px * .5 + px * .66 * .335);
    g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, papel);
    g.generateMipmap(g.TEXTURE_2D);
    [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([a, b]) => g.texParameteri(g.TEXTURE_2D, a, b));
    ate = calmo ? NB + NL : Math.min(ate, NB - 3); acordaPlaca();
  };
  g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0);
  acordaPlaca = vivo(placa, dt => {
    const r = ajusta(placa, g); if (r.width < 2) return false;
    T += dt; if (ate < NB + NL) ate = Math.min(NB + NL, ate + dt * 15);
    const bal = calmo || pega ? 0 : Math.sin(T * .7) * .10;
    sx += (ix + bal - sx) * Math.min(1, dt * 7); sy += (iy - sy) * Math.min(1, dt * 7); if (calmo) { sx = ix; sy = iy; }
    const D = 260, px = Math.min(r.width / (larg + 30), r.height / (ALT + 30)), f = px * 2 * D / r.height, asp = r.width / r.height;
    const ca = Math.cos(sx), sa = Math.sin(sx), cb = Math.cos(sy), sb = Math.sin(sy);
    const R = [ca, sb * sa, -cb * sa, 0, cb, sb, sa, -sb * ca, cb * ca]; // colunas x,y,z
    const n = 10, F = 800, col = (x, y, z, w) => [f / asp * x, f * y, (F + n) / (n - F) * z + (w ? 2 * F * n / (n - F) : 0), -z];
    const M = new Float32Array([...col(R[0], R[1], R[2]), ...col(R[3], R[4], R[5]), ...col(R[6], R[7], R[8]), ...col(0, 0, -D, 1)]);
    g.clear(g.COLOR_BUFFER_BIT); g.useProgram(p.p); g.bindVertexArray(v);
    g.uniformMatrix4fv(p.u.uM, false, M); g.uniform2f(p.u.uTam, larg, ALT); g.uniform1f(p.u.uAte, ate >= NB + NL ? 999 : ate);
    g.uniform3fv(p.u.uCB, rgb(CORES[chav.base][1])); g.uniform3fv(p.u.uCL, rgb(CORES[chav.letra][1])); g.uniform3f(p.u.uV, R[2], R[5], R[8]);
    g.uniform1f(p.u.uSombra, 1); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 1);
    g.uniform1f(p.u.uSombra, 0); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, NB + NL);
    return !calmo || pega;
  });
  placa.addEventListener('pointerdown', e => { pega = [e.clientX, e.clientY]; placa.setPointerCapture(e.pointerId); acordaPlaca(); });
  placa.addEventListener('pointermove', e => { if (!pega) return; ix = Math.max(-1, Math.min(1, ix + (e.clientX - pega[0]) * .006)); iy = Math.max(-1.1, Math.min(.05, iy + (e.clientY - pega[1]) * .006)); pega = [e.clientX, e.clientY]; acordaPlaca(); });
  ['pointerup', 'pointercancel'].forEach(k => placa.addEventListener(k, () => pega = null));
  (document.fonts ? document.fonts.load('600 40px Fraunces') : Promise.resolve()).then(novoNome, novoNome);
};

try { montaVaso(); montaPlaca(); if (calmo) { prog = 1.05; fase('pronto'); } else fase('imprimindo'); }
catch (e) { console.warn(e); document.documentElement.classList.add('sem3d'); }

/* se a página atualizar aberta, mantém o que a pessoa escreveu */
const lembra = window.claude && window.claude.hot;
if (lembra && lembra.snapshot) lembra.snapshot(() => ({ nome: chav.nome, base: chav.base, letra: chav.letra }));
if (lembra && lembra.ready) lembra.ready(d => { if (!d || !d.nome) return; $('nome').value = chav.nome = d.nome; chav.base = d.base; chav.letra = d.letra; $('corbase-' + d.base).checked = $('corletra-' + d.letra).checked = true; pedeChaveiro(); novoNome(); });
}
