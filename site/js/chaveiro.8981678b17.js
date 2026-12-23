(() => {
'use strict';
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const linear = hex => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
const limita = (x, a, b) => Math.min(b, Math.max(a, x));
const macio = (a, b, x) => { x = limita((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const abrirGL = tela => {
const g = tela.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
if (!g) return null;
const info = g.getExtension('WEBGL_debug_renderer_info');
return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER)) ? null : g;
};
const compilar = (g, fontes) => new Promise((ok, erro) => {
const paralelo = g.getExtension('KHR_parallel_shader_compile'), comeco = performance.now();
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
if (paralelo && feitos.some(f => !g.getProgramParameter(f.p, paralelo.COMPLETION_STATUS_KHR))) return performance.now() - comeco > 3000 ? erro(Error('demorou para compilar')) : setTimeout(espera, 24);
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
const vazio = tela => {
const g = tela.getContext('webgl2'), larg = 8, p = new Uint8Array(larg * tela.height * 4);
g.readPixels(Math.max(0, (tela.width - larg) >> 1), 0, larg, tela.height, g.RGBA, g.UNSIGNED_BYTE, p);
return !p.some(v => v);
};
const animar = (tela, quadro, plano, troca) => {
let ve = false, antes = 0, pedido = 0, mudou = true, escala = 1, soma = 0, n = 0, media = 0, travado = !!plano, feitos = 0;
const medida = { larg: 0, alt: 0 };
const passo = t => {
pedido = 0;
if (!ve) return;
const cru = t - antes, dt = limita(cru / 1000, .001, .05);
antes = t;
if (mudou) {
mudou = false;
medida.larg = tela.clientWidth; medida.alt = tela.clientHeight;
const d = plano ? limita(devicePixelRatio || 1, 1, 1.5) : limita(devicePixelRatio || 1, 1.5, 2) * escala;
const cabe = Math.min(1, Math.sqrt(2.6e6 / Math.max(1, medida.larg * medida.alt * d * d)));
const w = Math.round(medida.larg * d * cabe), h = Math.round(medida.alt * d * cabe);
if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
}
if (!medida.larg || !medida.alt) return;
const segue = quadro(dt, medida);
if (troca && (++feitos === 2 || feitos === 30) && vazio(tela)) return troca(); // nunca deixa o lugar vazio
if (!travado && segue && cru < 900) { // mais que isso é a aba que ficou parada
soma += Math.min(cru, 400);
if (++n === 40 || soma > 1500) {
const agora = soma / n;
soma = n = 0;
if (media) { if (agora > media * .88) { escala /= .75; travado = true; mudou = true; } media = 0; }
else if (agora > 22 && escala > .6) { media = agora; escala *= .75; mudou = true; }
if (troca && agora > 60 && (travado || escala < .6)) return troca();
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
const CLAREIA = Uint8Array.from({ length: 1025 }, (_, i) => Math.round(255 * Math.pow(i / 1024, 1 / 2.2)));
const tomDe = v => (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14);
const tinta = (r, g, b) => {
r *= .92; g *= .92; b *= .92;
const m = Math.max(r, g, b, 1e-4), k = .62 * tomDe(m) / m, f = c => CLAREIA[Math.round(1024 * limita(tomDe(c) * .38 + c * k, 0, 1))];
return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
};
const raiz = document.querySelector('[data-chaveiro]');
if (raiz) {
const acha = s => raiz.querySelector(s);
let tela = acha('canvas');
const campo = acha('[data-chaveiro-nome]'), pedir = acha('[data-chaveiro-pedir]');
const dados = JSON.parse(raiz.dataset.chaveiro);
const NB = 24, NL = 16, ALT = 20, EB = 3, EL = 2, NOME = 50, TAU = Math.PI * 2;
const escolha = grupo => { const i = raiz.querySelector('input[name=' + grupo + ']:checked'); return { hex: i.value, nome: i.parentNode.textContent.trim().toLowerCase(), na: i.dataset.na }; };
const limpo = () => campo.value.replace(/\s+/g, ' ').trim();
let acorda = () => {}, novoNome = () => {}, quadro;
let larg = 50, alvoLarg = 50, ate = calmo ? NB + NL : 0, ix = -.30, iy = -.60, sx = ix, sy = iy, solta = false, T = 0, folga = 16;
const pede = () => {
const n = limpo(), b = escolha('base'), l = escolha('letra');
acha('[data-chaveiro-base]').textContent = b.nome;
acha('[data-chaveiro-letra]').textContent = l.nome;
pedir.href = dados.zap + '?text=' + encodeURIComponent('Olá! Vim pelo site da Lilla em 3D e quero chaveiro ' + (n ? 'com o nome "' + n + '"' : 'personalizado') + ', base na cor ' + b.na + ' e letras na cor ' + l.na + '. Quanto fica?');
};
raiz.addEventListener('submit', e => e.preventDefault());
raiz.addEventListener('input', e => {
pede();
if (e.target === campo) novoNome(); else acorda();
});
const PX = 512, MM = ALT / PX; // a folha onde o nome é escrito
const mede = x => {
const txt = limpo() || campo.placeholder, letra = t => '600 ' + t + 'px Fraunces, Georgia, serif';
x.font = letra(PX * .64);
const cheia = x.measureText(txt).width * MM, corpo = PX * .64 * Math.min(1, NOME / cheia), tw = Math.min(NOME, cheia); // nome comprido: a letra diminui
larg = Math.max(32, tw + 17.5);
if (!calmo) ate = Math.min(ate, NB - 3);
folga = 12;
return { txt, fonte: letra(corpo), x: 11 / MM + (larg - 17.5 - tw) / 2 / MM, y: PX * .5 + corpo * .335 };
};
const avanca = dt => {
let mexe = false;
if (ate < NB + NL) { ate = Math.min(NB + NL, ate + dt * 14); mexe = true; }
if (calmo || Math.abs(larg - alvoLarg) < .05) alvoLarg = larg; else { alvoLarg += (larg - alvoLarg) * Math.min(1, dt * 9); mexe = true; }
if (!calmo && !solta) { T += dt; folga -= dt; if (folga > 0) mexe = true; }
const bal = calmo || solta ? 0 : Math.sin(T * .75) * .11 * macio(0, 2.5, folga), k = calmo ? 1 : Math.min(1, dt * 7);
if (Math.abs(ix + bal - sx) + Math.abs(iy - sy) > .0006) mexe = true;
sx += (ix + bal - sx) * k; sy += (iy - sy) * k;
return mexe || solta;
};
const olhar = (W, H) => { // tamanho na tela e para onde vão os lados da peça
const ca = Math.cos(sx), sa = Math.sin(sx), cb = Math.cos(sy), sb = Math.sin(sy);
return { px: Math.min(W / (alvoLarg + 27), H / (ALT + 22)), lado: 2.25 * ca, R: [ca, sb * sa, -cb * sa, 0, cb, sb, sa, -sb * ca, cb * ca] };
};
const ARGOLA = { d: [-.928, .359, .100], e: [.100, -.020, .995], raio: 8.8 };
const liga = troca => { // sem troca, já é o desenho sem placa
acorda = animar(tela, quadro, !troca, troca);
arrastar(tela, (dx, dy) => { ix = limita(ix + dx * .006, -1, 1); iy = limita(iy + dy * .006, -1.1, .05); acorda(); }, p => { solta = p; folga = 8; acorda(); });
raiz.pose = (a, b, c) => { ix = sx = a; iy = sy = b; ate = c === undefined ? NB + NL : c; folga = 0; T = 0; alvoLarg = larg; quadro(.0001, { larg: tela.clientWidth, alt: tela.clientHeight }); };
raiz.classList.add('viva');
novoNome();
if (document.fonts) document.fonts.load('600 40px Fraunces').then(() => novoNome(), () => {});
};
const CAMADAS_V = `
in vec2 a;uniform mat4 uM;uniform vec2 uTam;uniform float uSombra;out vec2 vX;flat out float vI;
void main(){
float i=float(gl_InstanceID);vI=i;
float z=i<${NB}.?(i+1.)/${NB}.*${EB}.:${EB}.+(i-${NB}.+1.)/${NL}.*${EL}.;
vX=a*(uSombra>.5?uTam*.5+22.:i<${NB}.?uTam*.5+1.:uTam*vec2(.5,.40));gl_Position=uM*vec4(vX+(uSombra>.5?vec2(3.,-5.):vec2(0)),uSombra>.5?-7.:z,1.);
}`;
const CAMADAS_F = LUZ + `
in vec2 vX;flat in float vI;out vec4 o;
uniform vec2 uTam;uniform sampler2D uT;uniform vec3 uCB,uCL,uV;uniform float uAte,uSombra;
float cx(vec2 q){vec2 b=uTam*.5,d=abs(q)-b+4.6;return length(max(d,0.))+min(max(d.x,d.y),0.)-4.6;}
float sb(vec2 q){return max(cx(q),2.4-length(q-vec2(-uTam.x*.5+5.6,0)));}
float tx(vec2 q){vec2 u=q/uTam+.5;return (u.x<0.||u.x>1.||u.y<0.||u.y>1.)?0.:texture(uT,vec2(u.x,1.-u.y)).r;}
void main(){
if(uSombra>.5){float s=sv(13.,-9.,cx(vX))*.46;o=vec4(vec3(.09,.015,.055)*s,s);return;}
float inteira=floor(uAte),i=vI;
if(i>inteira||(i==inteira&&vX.x/uTam.x+.5>fract(uAte)))discard;
bool L=i>=${NB}.,topo=i==${NB - 1}.||i==${NB + NL - 1}.||i>=inteira-1.;float d,e=L?.10:.12;vec2 gr;
if(L){d=.5-tx(vX);if(d>.49||(!topo&&d<-.494))discard;}
else{d=sb(vX);if(d>.6||(!topo&&d<-1.))discard;}
if(L){gr=-vec2(tx(vX+vec2(e,0))-tx(vX-vec2(e,0)),tx(vX+vec2(0,e))-tx(vX-vec2(0,e)));}
else{gr=vec2(sb(vX+vec2(e,0))-sb(vX-vec2(e,0)),sb(vX+vec2(0,e))-sb(vX-vec2(0,e)));}
float al=clamp(.5-d/max(fwidth(d),1e-4),0.,1.);if(al<.01)discard;
vec3 cor=L?uCL:uCB,N;
if(topo){float r=(vX.x+(L?-1.:1.)*vX.y)*2.1,q=fwidth(r);N=normalize(vec3(vec2(1.,L?-1.:1.)*sin(r*6.2831853)*.11*clamp(1.-q*1.5,0.,1.),1.));
float bq=L?0.:sv(-.55,0.,d);N=normalize(N+vec3(gr/max(length(gr),1e-4)*bq*.9,0.));}
else N=normalize(vec3(gr/max(length(gr),1e-4),mod(i,2.)>.5?.40:-.08));
float dif=clamp(dot(N,normalize(vec3(-.45,.62,.85)))*.62+.38,0.,1.);dif*=dif;
float oc=1.;
if(!L&&topo){float s=0.;for(int k=1;k<=5;k++)s=max(s,sv(.30,.70,tx(vX-vec2(.42,-.58)*float(k)*.50))*(1.-.10*float(k)));oc=mix(1.,.40,s);}
if(!topo)oc=.82;
vec3 c=cor*(dif*1.62*oc+vec3(.20,.165,.22)*oc),R=reflect(-uV,N);
c+=estudio(normalize(vec3(R.x,R.z*.55+R.y*.6,R.z*.5+.2)))*(.045+.35*pow(1.-clamp(dot(N,uV),0.,1.),4.))*oc;
float q=i-inteira;if(uAte<${NB + NL}.&&q>-2.)c=mix(c,vec3(1.9,.52,.13),.75*exp(-abs(vX.x/uTam.x+.5-fract(uAte))*5.)*(q==0.?1.:.4));
o=vec4(filme(c)*al,al);
}`;
const ARO_V = `
in vec2 a;uniform mat4 uM;uniform vec2 uTam;out vec3 vN;out float vZ;
void main(){
float t=a.x*6.2831853,s=a.y*6.2831853;vec3 d=normalize(vec3(-.93,.36,.10)),e=normalize(vec3(.10,-.02,1.)),n=cross(d,e),C=vec3(-uTam.x*.5+5.6,0,1.6)+d*8.8;
vec3 r=cos(t)*d+sin(t)*e;vN=cos(s)*r+sin(s)*n;vec3 P=C+r*8.8+vN*.85;vZ=P.z-1.5;gl_Position=uM*vec4(P,1.);
}`;
const ARO_F = LUZ + `
in vec3 vN;in float vZ;out vec4 o;uniform vec3 uV;uniform float uCima;
void main(){
if(vZ*uCima<0.)discard;
vec3 N=normalize(vN),R=reflect(-uV,N);float d=clamp(dot(N,normalize(vec3(-.45,.62,.85)))*.6+.4,0.,1.);
vec3 c=vec3(.60,.59,.62)*(d*d*.75+.10)+estudio(normalize(vec3(R.x,R.y*.75+R.z*.35,R.z*.7)))*vec3(.92,.90,.95)*.78;
o=vec4(filme(c),1.);
}`;
const montar = async (g, troca) => {
const P = await compilar(g, { camadas: [CAMADAS_V, CAMADAS_F], aro: [ARO_V, ARO_F] });
const folha = malhaGL(g, P.camadas, [-1, -1, 1, -1, -1, 1, 1, 1], 2, [['a', 2, 0]]);
const A = 72, B = 14, ap = [], ai = [];
for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) ap.push(i / A, j / B);
for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const p = i * (B + 1) + j, q = p + B + 1; ai.push(p, q, p + 1, p + 1, q, q + 1); }
const aro = malhaGL(g, P.aro, ap, 2, [['a', 2, 0]], ai);
const tex = g.createTexture(), papel = document.createElement('canvas'), x = papel.getContext('2d');
novoNome = () => {
const m = mede(x);
papel.width = Math.min(3072, Math.round(larg / MM)); papel.height = PX;
x.fillStyle = '#000'; x.fillRect(0, 0, papel.width, PX);
if ('filter' in x) x.filter = 'blur(2.4px)';
x.fillStyle = '#fff'; x.font = m.fonte; x.textBaseline = 'alphabetic';
x.save(); x.scale(papel.width * MM / larg, 1);
x.fillText(m.txt, m.x, m.y);
x.restore();
g.bindTexture(g.TEXTURE_2D, tex);
g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, papel);
g.generateMipmap(g.TEXTURE_2D);
[[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v));
acorda();
};
g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0);
quadro = (dt, { larg: W, alt: H }) => {
const mexe = avanca(dt), { px, lado, R } = olhar(W, H), D = 260, f = px * 2 * D / H, prop = W / H, n = 10, F = 800; // em R, as colunas x, y e z
const col = (a, b, c, w) => [f / prop * a, f * b, (F + n) / (n - F) * c + (w ? 2 * F * n / (n - F) : 0), -c];
const comum = { uM: new Float32Array([...col(R[0], R[1], R[2]), ...col(R[3], R[4], R[5]), ...col(R[6], R[7], R[8]), ...col(lado, 0, -D, 1)]), uTam: [larg, ALT],
uAte: ate >= NB + NL ? 999 : ate, uCB: linear(escolha('base').hex), uCL: linear(escolha('letra').hex), uV: [R[2], R[5], R[8]], uT: 0, uSombra: 0 };
g.viewport(0, 0, tela.width, tela.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex);
usar(g, P.camadas, comum, { uSombra: 1 }); g.bindVertexArray(folha); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 1);
const anel = c => { g.enable(g.DEPTH_TEST); g.clear(g.DEPTH_BUFFER_BIT); usar(g, P.aro, comum, { uCima: c }); g.bindVertexArray(aro); g.drawElements(g.TRIANGLES, ai.length, g.UNSIGNED_SHORT, 0); g.disable(g.DEPTH_TEST); };
const comAro = ate > NB;
if (comAro) anel(-1);
usar(g, P.camadas, comum); g.bindVertexArray(folha); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, NB + NL);
if (comAro) anel(1);
return mexe;
};
liga(troca);
};
const semPlaca = () => {
const outra = tela.cloneNode(false), x = outra.getContext('2d'); // canvas que já pediu WebGL não aceita outro desenho
if (!x) return;
tela.replaceWith(outra);
tela = outra;
let nome, placa, maiores;
const chapa = sobra => { // a base com o furo da argola, com o meio em 0
const p = new Path2D(), w = larg / 2 + sobra, h = ALT / 2 + sobra, r = 4.6 + sobra;
p.moveTo(-w + r, -h); p.arcTo(w, -h, w, h, r); p.arcTo(w, h, -w, h, r); p.arcTo(-w, h, -w, -h, r); p.arcTo(-w, -h, w, -h, r); p.closePath();
if (!sobra) { p.moveTo(-larg / 2 + 8, 0); p.arc(-larg / 2 + 5.6, 0, 2.4, 0, TAU); }
return p;
};
novoNome = () => { nome = mede(x); placa = chapa(0); maiores = Array.from({ length: 20 }, (_, i) => chapa(i * .62 - 3)); acorda(); };
quadro = (dt, { larg: W, alt: H }) => {
const mexe = avanca(dt), { px, lado, R } = olhar(W, H), d = tela.width / W, k = px * d;
const plano = (z, dx = 0, dy = 0) => x.setTransform(k * R[0], -k * R[1], -k * R[3], k * R[4], d * W / 2 + k * (R[6] * z + lado + dx), d * H / 2 - k * (R[7] * z + dy));
const tom = (c, f, h = 0) => tinta(...c.map((v, i) => (v * f + .012) * (1 - h) + [1.9, .52, .13][i] * h));
const cb = linear(escolha('base').hex), cl = linear(escolha('letra').hex), claro = 1 + 1.6 * Math.max(0, sx);
const escreve = () => { x.scale(MM, MM); x.translate(-larg / 2 / MM, -PX / 2); x.font = nome.fonte; x.textBaseline = 'alphabetic'; x.fillText(nome.txt, nome.x, nome.y); };
const argola = cima => { // metade passa por baixo da peça, metade por cima
const { d: A, e: B, raio } = ARGOLA, C = [-larg / 2 + 5.6 + A[0] * raio, A[1] * raio, 1.6 + A[2] * raio];
x.setTransform(d, 0, 0, d, 0, 0); x.beginPath();
for (let i = 0, liga = false; i <= 96; i++) {
const c = Math.cos(i / 96 * TAU) * raio, s = Math.sin(i / 96 * TAU) * raio, [X, Y, Z] = C.map((v, j) => v + c * A[j] + s * B[j]), ve = (Z - 1.5) * cima >= -.4;
if (ve) { const u = W / 2 + px * (R[0] * X + R[3] * Y + R[6] * Z + lado), v = H / 2 - px * (R[1] * X + R[4] * Y + R[7] * Z); if (liga) x.lineTo(u, v); else x.moveTo(u, v); }
liga = ve;
}
x.lineJoin = 'round'; x.lineCap = 'butt';
for (const [l, c] of [[1.75, '#544E5B'], [1.4, '#8F8A97'], [.85, '#C9C5D0'], [.3, '#FBFAFE']]) { x.lineWidth = l * px; x.strokeStyle = c; x.stroke(); }
};
x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, tela.width, tela.height);
x.fillStyle = 'rgba(30,8,20,.029)'; plano(-7, 3, -5); for (const p of maiores) x.fill(p);
const cheias = Math.floor(ate), parte = ate - cheias;
if (ate > NB) argola(-1);
for (let i = 0; i <= Math.min(cheias, NB + NL - 1); i++) {
const L = i >= NB, z = L ? EB + (i - NB + 1) / NL * EL : (i + 1) / NB * EB, topo = i === NB - 1 || i === NB + NL - 1 || i >= cheias - 1, c = L ? cl : cb;
x.save(); plano(z);
if (i === cheias) { x.beginPath(); x.rect(-larg / 2 - 1, -ALT, parte * (larg + 2), ALT * 2); x.clip(); }
if (ate < NB + NL && i >= cheias - 1) { // o plástico que acabou de sair ainda está quente
const g = x.createLinearGradient(-larg / 2 + parte * larg - 16, 0, -larg / 2 + parte * larg + (i === cheias ? 0 : 16), 0);
g.addColorStop(0, tom(c, 1.32)); g.addColorStop(i === cheias ? 1 : .5, tom(c, 1.32, i === cheias ? .75 : .3)); if (i < cheias) g.addColorStop(1, tom(c, 1.32));
x.fillStyle = g;
} else if (topo) {
const g = x.createLinearGradient(-larg * .4, -ALT * .8, larg * .4, ALT * .8);
g.addColorStop(0, tom(c, 1.48)); g.addColorStop(1, tom(c, 1.22));
x.fillStyle = g;
} else x.fillStyle = tom(c, (i % 2 ? .27 : .17) * claro);
if (L) escreve(); else x.fill(placa, 'evenodd');
if (i === NB - 1) { // a beirada da base pega luz, e a letra faz sombra nela
x.lineWidth = .3; x.strokeStyle = 'rgba(255,255,255,.30)'; x.stroke(placa);
if (ate > NB) { x.clip(placa, 'evenodd'); x.fillStyle = 'rgba(30,8,20,.13)'; const forca = Math.min(1, (ate - NB) / NL); for (let s = 1; s <= 5; s++) { plano(z, .21 * s * forca, -.29 * s * forca); escreve(); } }
}
x.restore();
}
if (ate > NB) argola(1);
return mexe;
};
liga();
};
const ligar = () => {
const g = abrirGL(tela);
if (!g) return semPlaca();
let trocou = false;
const troca = () => {
if (trocou) return;
trocou = true;
semPlaca();
const solta = g.getExtension('WEBGL_lose_context');
if (solta) solta.loseContext(); // libera a memória da placa
};
tela.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => { if (g.isContextLost()) troca(); }, 3000); });
tela.addEventListener('webglcontextrestored', () => { if (!trocou) montar(g, troca).catch(troca); }, { once: true });
montar(g, troca).catch(e => { console.warn(e); troca(); });
};
pede();
requestAnimationFrame(() => setTimeout(ligar, 0));
}
})();
