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
const TAU = Math.PI * 2, MESA = 1.28, VOLTAS = 36, PASSO = 1 / VOLTAS;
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
const contaVaso = (P, s) => {
const R = raios(s), k = fundura(s.n), f = Math.PI / s.n, N = 40;
let volta = 0, larg = 0;
for (let i = 0; i < N; i++) {
const [d, p, q] = folha(R, s.n, k, (i + .5) / N);
volta += 20 * s.n * (p - .0063) * Math.atan2(q * Math.sin(f), q * Math.cos(f) - d) / N;
larg = Math.max(larg, d + p);
}
const g = P.g[0] * volta * s.h + P.g[1] * R[0] * R[0] * 100, h = s.h * (P.h[0] + P.h[1] * volta + P.h[2] * s.n) + P.h[3];
return { g, h, larg: larg * 20, preco: Math.ceil((P.r[0] + P.r[1] * g + P.r[2] * h) / 5 - 1e-9) * 5 };
};
const camera = (h, sobe, larg, alt, alvo, tela) => {
const H = h / 10, D = 9.5, A = alvo.clientHeight, perto = 1 / (1 + (h - 20) * (h > 20 ? .044 : .029));
const px = Math.min(A * .415, alvo.clientWidth * (larg > 700 ? .40 : .375)) * perto, f = px * 2 * D / alt, prop = larg / alt;
const cs = Math.cos(sobe), sn = Math.sin(sobe), olho = [0, H * .5 + D * sn, D * cs];
const ver = (x, y, z) => { const Y = y - olho[1], Z = z - olho[2]; return [x, cs * Y - sn * Z, sn * Y + cs * Z]; };
const o = ver(0, 0, 0), oy = 1 - (A * .825 - tela.offsetTop) / alt * 2 - f * o[1] / -o[2];
const ponto = (x, y, z) => { const e = ver(x, y, z); return [(f / prop * e[0] / -e[2] * .5 + .5) * larg, (.5 - (f * e[1] / -e[2] + oy) * .5) * alt]; };
const escala = (x, y, z) => px * D / -ver(x, y, z)[2]; // pontos de tela por decímetro, naquele lugar
return { H, larg, alt, px, f, prop, oy, olho, cs, sn, ver, ponto, escala, mesa: ponto(0, 0, MESA)[1] - ponto(0, 0, -MESA)[1] };
};
const estudio = (x, y, z) => {
const a = Math.atan2(x, z), k = macio(-.35, .95, y), c = .85 * macio(.72, .95, y);
const l = macio(.52, .24, Math.abs(a + .85)) * macio(-.45, -.05, y) * macio(.98, .70, y), d = macio(.26, .05, Math.abs(a - 1.62)) * macio(-.5, -.1, y) * macio(.98, .75, y);
return [.045 + .255 * k + 1.95 * l + 1.10 * d + c, .012 + .198 * k + 1.80 * l + .78 * d + c, .028 + .332 * k + 1.86 * l + 1.30 * d + c];
};
const RISCOS = [[0, 'rgba(24,4,16,.24)'], [-.48, 'rgba(255,255,255,.10)']]; // o sulco e o brilho de cada camada
const pintor = () => {
const C = VOLTAS * 2; // duas camadas à vista por volta do bico
let x, n, k, tw, giro, cam, K, S, W, X, Z, U, V, D, L, pronta; // X e Z no espaço, U e V na tela, D centro das pétalas, L a luz de cada pedacinho
const prepara = (nn, kk, t, R, g, c) => {
n = nn; k = kk; tw = t; giro = g; cam = c;
K = Math.max(12, Math.round(120 / n / 2) * 2); S = n * K; W = S + 1;
const total = (C + 1) * W;
if (!X || X.length !== total) { [X, Z, U, V] = [0, 0, 0, 0].map(() => new Float32Array(total)); L = new Float32Array(C * S * 9); }
D = new Float32Array(C + 1); pronta = new Uint8Array(C);
const passo = TAU / S, cp = Math.cos(passo), sp = Math.sin(passo), raioDe = new Float32Array(K);
for (let j = 0, o = 0; j <= C; j++) {
const v = j / C, f = folha(R, n, k, v), y = v * cam.H - cam.olho[1], w = -.5 * TAU / n - tw * v + giro;
D[j] = f[0];
for (let i = 0; i < K; i++) raioDe[i] = borda(f, (i / K - .5) * TAU / n);
let co = Math.cos(w), se = Math.sin(w);
for (let i = 0; i <= S; i++, o++) {
const r = raioDe[i % K], px = X[o] = r * co, pz = Z[o] = r * se, z = pz - cam.olho[2], d = -(cam.sn * y + cam.cs * z), q = co;
U[o] = (cam.f / cam.prop * px / d * .5 + .5) * cam.larg;
V[o] = (.5 - (cam.f * (cam.cs * y - cam.sn * z) / d + cam.oy) * .5) * cam.alt;
co = co * cp - se * sp; se = se * cp + q * sp;
}
}
};
const ilumina = j => {
if (pronta[j]) return;
pronta[j] = 1;
const v = (j + .5) / C, y = v * cam.H, dc = (D[j] + D[j + 1]) / 2, chao = .42 + .58 * macio(-.03, .26, y), funda = limita(k * 3, 0, 1);
for (let i = 0, a = j * W, o = j * S * 9; i < S; i++, a++, o += 9) {
const c = a + W, px = (X[a] + X[a + 1] + X[c] + X[c + 1]) / 4, pz = (Z[a] + Z[a + 1] + Z[c] + Z[c + 1]) / 4, w = Math.floor(i / K) * TAU / n - tw * v + giro;
let mx = px - dc * Math.cos(w), mz = pz - dc * Math.sin(w), l = Math.sqrt(mx * mx + mz * mz); mx /= l; mz /= l;
let ny = -(mx * (X[c] + X[c + 1] - X[a] - X[a + 1]) + mz * (Z[c] + Z[c + 1] - Z[a] - Z[a + 1])) / 2 * C / cam.H;
l = Math.sqrt(1 + ny * ny); let nx = mx / l, nz = mz / l; ny /= l;
let vx = -px, vy = cam.olho[1] - y, vz = cam.olho[2] - pz; l = Math.sqrt(vx * vx + vy * vy + vz * vz); vx /= l; vy /= l; vz /= l;
let nv = nx * vx + ny * vy + nz * vz;
const dentro = nv < 0;
if (dentro) { nx = -nx; ny = -ny; nz = -nz; nv = -nv; }
let d = limita((-.571 * nx + .571 * ny + .590 * nz + .28) / 1.28, 0, 1); d *= d * 1.72;
const oc = dentro ? 1 : (1 - .62 * Math.pow(macio(.20, .5, Math.abs((i % K + .5) / K - .5)), 1.6) * funda) * chao;
const s = .5 + .5 * ny, e = .75 * Math.pow(limita((.927 * nx + .199 * ny - .319 * nz) * .5 + .5, 0, 1), 4.5), f = (.042 + .62 * Math.pow(1 - nv, 4.5)) * oc * (dentro ? .3 : 1);
const q = estudio(2 * nv * nx - vx, 2 * nv * ny - vy, 2 * nv * nz - vz);
L[o] = d * .25; L[o + 1] = oc * (d * .75 + .13 + .17 * s + .62 * e); L[o + 2] = oc * (d * .731 + .05 + .195 * s + .42 * e); L[o + 3] = oc * (d * .72 + .09 + .24 * s + .80 * e);
L[o + 4] = q[0] * f; L[o + 5] = q[1] * f; L[o + 6] = q[2] * f; L[o + 7] = dentro ? 1 : 0;
}
};
const altura = (e, v, q) => { let f = (e / K - .5) / n - tw * v / TAU; f -= Math.floor(f); return Math.floor(q - f) + f; };
const camadas = (a, b, tintaDe, q, p = 1, soFrente) => {
const topo = q === undefined ? 1 : Math.min(1, q * PASSO), N = S / 2, lado = new Uint8Array(N);
let larg = 0; // por dentro, só aparece o que a boca deixa ver
for (let i = 0, o = Math.ceil(topo * C) * W; i < S; i += 4) larg = Math.max(larg, Math.hypot(X[o + i], Z[o + i]));
const fundo = topo - (2.2 * larg * (cam.olho[1] - topo * cam.H) / cam.olho[2] + .12) / cam.H;
x.lineWidth = 1.1; x.lineJoin = 'round'; x.lineCap = 'butt';
for (let j = a; j < b; j += p) {
ilumina(j);
const v = (j + p / 2) / C, [tr, tg, tb] = tintaDe(v), subindo = q !== undefined && j / 2 > q - 2, o = j * W, up = p * W, luz = j * S * 9;
const calor = q === undefined ? 0 : Math.max(0, Math.exp(-Math.max(0, q - v * VOLTAS) * .8) - .0273) * .905, // some de vez depois de 4 voltas e meia
escuro = .10 + .90 * Math.exp(-Math.max(0, topo - v) * cam.H * 1.5);
const i0 = (Math.floor(((-Math.PI / 2 - giro + tw * v) / (TAU / n) + .5) * K) % S + S) % S; // o ponto mais longe de quem olha
const cor = e => {
const l = luz + e * 9, dentro = L[l + 7] > 0, oc = dentro ? escuro : 1, h = dentro ? calor * .4 : calor;
const r = tr * (L[l] + oc * L[l + 1]) + L[l + 4] * oc, g = tg * (L[l] * .975 + oc * L[l + 2]) + L[l + 5] * oc, z = tb * (L[l] * .96 + oc * L[l + 3]) + L[l + 6] * oc;
return tinta(r + (1.9 - r) * h, g + (.52 - g) * h, z + (.13 - z) * h);
};
for (const s of [1, -1]) { // do mais longe ao mais perto, por um lado e depois pelo outro
const onde = i => (i0 + (s > 0 ? i : -i - 1) + S) % S;
for (let i = 0; i < N; i++) { // 1: vista por dentro. 2: por fora. 0: escondida, ou o bico ainda não passou
const e = onde(i);
lado[i] = subindo && altura(e + .5, v, q) <= j / 2 ? 0 : L[luz + e * 9 + 7] > 0 ? (soFrente || v < fundo ? 0 : 1) : 2;
}
const vert = i => o + (i0 + i * s + S) % S;
const alto = r => { // o ponto de cima da fita; na volta que está sendo feita, só até onde o bico chegou
const f = subindo ? limita((altura(r - o, v, q) - j / 2) * 2 / p, 0, 1) : 1, c = r + up;
x.lineTo(U[r] + (U[c] - U[r]) * f, V[r] + (V[c] - V[r]) * f - .8);
};
for (let de = 0, ate; de < N; de = ate) { // um trecho de cada vez, da mesma pétala e virado para o mesmo lado
for (ate = de + 1; ate < N && lado[ate] === lado[de] && (vert(ate) - o) % K; ate++);
if (!lado[de]) continue;
const c0 = vert(de), c1 = vert(ate), u0 = U[c0], u1 = U[c1], l = u1 - u0;
if (lado[de] === 2 && ate < N / 2 && v > fundo && Math.abs(l) < 5) continue; // dobra do lado de lá, atrás da pétala vizinha
if (Math.abs(l) < 1) x.fillStyle = cor(onde(de));
else {
const g = x.createLinearGradient(u0, 0, u1, 0);
for (let i = de; i < ate; i++) g.addColorStop(limita(((U[vert(i)] + U[vert(i + 1)]) / 2 - u0) / l, 0, 1), cor(onde(i)));
x.fillStyle = g;
}
const sobra = Math.sign(l) * .7, de0 = de || s < 0 ? 0 : sobra, ate0 = (ate === N ? s > 0 : lado[ate] === lado[de]) ? sobra : 0; // sobra um fio nos encontros, para não abrir fresta
x.beginPath();
x.moveTo(u0 - de0, V[c0]);
for (let i = de + 1; i < ate; i++) { const r = vert(i); x.lineTo(U[r], V[r]); }
x.lineTo(u1 + ate0, V[c1]); if (ate0 && !subindo) x.lineTo(U[c1 + up] + ate0, V[c1 + up] - .8);
for (let i = ate; i >= de; i--) alto(vert(i));
x.fill();
if (p === 1) for (const [dy, tom] of RISCOS) {
x.beginPath();
for (let i = de; i <= ate; i++) { const r = vert(i), h = V[r] - .55 + dy * (V[r] - V[r + W]); if (i > de) x.lineTo(U[r], h); else x.moveTo(U[r], h); }
x.strokeStyle = tom; x.stroke();
}
}
}
}
};
const beirada = (tint, q) => {
const quente = q === undefined ? 0 : .8, v = q === undefined ? 1 : Math.min(1, q * PASSO), c = (i, forte) => tint[i] * 1.05 * (1 - quente) + (quente ? forte * quente : .03);
x.beginPath();
for (let i = 0, antes = 0; i <= S; i++) {
const h = q === undefined ? VOLTAS : limita(altura(i % S, v, q), 0, VOLTAS), j = Math.min(C - 1, Math.floor(h * 2)), f = h * 2 - j, r = j * W + i;
const u = U[r] + (U[r + W] - U[r]) * f, y = V[r] + (V[r + W] - V[r]) * f;
if (i && Math.abs(h - antes) < .5) x.lineTo(u, y); else x.moveTo(u, y);
antes = h;
}
x.lineJoin = x.lineCap = 'round'; x.lineWidth = Math.max(1.4, cam.px * .0125);
x.strokeStyle = tinta(c(0, 1.9), c(1, .56), c(2, .17));
x.stroke();
};
const fundoDoVaso = (tint, q) => {
const h = q === undefined ? 0 : .4 * Math.exp(-q * .8), c = (i, luz, forte) => (tint[i] * luz + .02) * (1 - h) + forte * h;
x.beginPath();
for (let i = 0; i < S; i++) if (i) x.lineTo(U[i], V[i]); else x.moveTo(U[i], V[i]);
x.fillStyle = tinta(c(0, .65, 1.9), c(1, .61, .52), c(2, .65, .13)); x.fill();
};
const faixa = (a, b) => {
let cima = 1e5, baixo = -1e5;
for (let i = 0; i < S; i++) { cima = Math.min(cima, V[b * W + i]); baixo = Math.max(baixo, V[a * W + i]); }
return [Math.floor(cima) - 6, Math.ceil(baixo) + 6];
};
const naMesa = f => { // só em cima da mesa, e por baixo do que já está desenhado
x.save();
x.beginPath();
[[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { const p = cam.ponto(a * MESA, 0, b * MESA); if (i) x.lineTo(...p); else x.moveTo(...p); });
x.clip();
x.globalCompositeOperation = 'destination-over';
f();
x.restore();
};
const mancha = (j, dx, dz, esc, forca) => {
x.beginPath();
for (let i = 0; i < S; i += 2) { const o = j * W + i, p = cam.ponto(X[o] * esc + dx, 0, Z[o] * esc + dz); if (i) x.lineTo(...p); else x.moveTo(...p); }
x.fillStyle = 'rgba(14,2,9,' + forca + ')'; x.fill();
};
const sombra = (a, b) => naMesa(() => {
if (a === 0) for (let i = 0; i < 16; i++) mancha(0, 0, 0, 1.01 + i * .026, .042);
for (let j = a * 2; j < b * 2; j++) { const y = (j + .5) / C * cam.H; mancha(j, .46 * y, -.40 * y, 1 + .10 * y, .015); }
});
const risco = (de, passo, ate, forca, larg) => {
x.beginPath();
for (let o = de, i = 0; i <= ate; i++, o += passo) if (i) x.lineTo(U[o], V[o]); else x.moveTo(U[o], V[o]);
x.strokeStyle = 'rgba(206,178,240,' + forca + ')'; x.lineWidth = larg; x.stroke();
};
const fantasma = forca => {
x.save();
x.globalCompositeOperation = 'lighter';
const cm = Math.round(cam.H * 10);
for (let i = 0; i <= cm; i++) {
const o = Math.round(i / cm * C) * W, ponta = i === cm ? .85 : i === 0 ? .6 : .26;
risco(o, 1, S, ponta * forca, i % cm ? 1 : 1.6);
if (i % 2) { x.fillStyle = 'rgba(168,120,210,' + .030 * forca + ')'; x.fill(); }
}
const lados = [[], []]; // o contorno
for (let j = 0; j <= C; j++) {
let a = j * W, b = a;
for (let i = j * W; i < j * W + S; i++) { if (U[i] < U[a]) a = i; if (U[i] > U[b]) b = i; }
lados[0].push(a); lados[1].push(b);
}
x.beginPath();
[...lados[0], ...lados[1].reverse()].forEach((r, i) => { if (i) x.lineTo(U[r], V[r]); else x.moveTo(U[r], V[r]); });
x.fillStyle = 'rgba(168,120,210,' + .10 * forca + ')'; x.fill();
for (const l of lados) for (const [grosso, tom] of [[5, .10], [1.8, .62]]) {
x.beginPath();
l.forEach((r, i) => { if (i) x.lineTo(U[r], V[r]); else x.moveTo(U[r], V[r]); });
x.strokeStyle = 'rgba(214,180,246,' + tom * forca + ')'; x.lineWidth = grosso; x.stroke();
}
for (let i = 0; i < n; i++) { risco(i * K, W, C, .62 * forca, 1.5); risco(i * K + K / 2, W, C, .20 * forca, 1); risco(i * K + Math.round(K / 4), W, C, .10 * forca, 1); risco(i * K + Math.round(3 * K / 4), W, C, .10 * forca, 1); }
x.restore();
};
return { C, prepara, camadas, beirada, fundoDoVaso, faixa, sombra, fantasma, em: c => { x = c; } };
};
const raiz = document.querySelector('[data-vaso]');
if (raiz) {
const acha = s => raiz.querySelector(s);
let tela = acha('canvas');
const alvo = acha('[data-vaso-alvo]'), cota = acha('[data-vaso-cota]'), form = acha('[data-vaso-form]');
const botao = acha('[data-vaso-imprimir]'), estado = acha('[data-vaso-estado]'), pedir = acha('[data-vaso-pedir]');
const dados = JSON.parse(raiz.dataset.vaso);
const CAMPOS = ['n', 'tw', 'b', 'm', 'h'];
const cores = [...form.querySelectorAll('input[name=cor]')].map(i => ({
campo: i, hex: i.value, nome: i.parentNode.textContent.trim().toLowerCase(),
id: i.parentNode.textContent.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}));
const quer = {}, suave = {};
let cor = cores.find(c => c.campo.checked) || cores[0];
const conta = s => contaVaso(dados.conta, s);
let modo = '', prog = 0, tempo = 10, acorda = () => {}, plano = false, pressa = 1;
let giro = -.5, sobe = .245, solta = false, so = '', cabeca = 0, cheio = 1, folga = 12, luz = calmo ? 1 : 0;
const bico = [0, 3, 0];
let quadro; // o desenho de um quadro, em 3D ou sem placa
const camadas = () => quer.h * 50; // 0,2 mm por camada
const codigo = () => CAMPOS.map(c => quer[c]).join('-') + '-' + cor.id;
const rotulo = (t, resto) => { botao.firstElementChild.textContent = t; botao.lastElementChild.textContent = resto || ''; };
const diz = t => { if (estado.textContent !== t) estado.textContent = t; };
let espera = 0;
const guarda = () => {
clearTimeout(espera);
espera = setTimeout(() => { try { history.replaceState(null, '', '#' + codigo()); } catch (e) { /* fica o endereço de antes */ } }, 250);
};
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
raiz.dataset.codigo = codigo(); // a loja lê daqui o vaso que está na tela (loja-medida.js)
if (dados.link && modo) guarda();
};
const fase = novo => {
modo = raiz.dataset.modo = novo;
botao.setAttribute('aria-disabled', novo === 'imprimindo');
botao.style.setProperty('--p', 0);
rotulo(novo === 'previa' ? 'Dar o ok e imprimir' : novo === 'pronto' ? 'Imprimir de novo' : 'Imprimindo');
diz(novo === 'previa' ? 'Esta é a prévia. Gostou? Dê o ok e ela imprime.'
: novo === 'pronto' ? 'Pronto. Na impressora são algumas horas.' : 'Imprimindo o seu vaso, camada por camada.');
acorda();
};
const imprime = pediu => { const pronto = calmo && !pediu; prog = pronto ? 2 : 0; pressa = 1; fase(pronto ? 'pronto' : 'imprimindo'); };
const muda = (novo, corNova) => {
const antes = quer.n;
Object.assign(quer, novo);
if (antes && antes !== quer.n) suave.dobra = calmo ? 1 : 0; // as pétalas nascem de novo
if (corNova && corNova !== cor) troca(corNova);
mostra();
};
let corA = linear(cor.hex), corB = corA, onda = 2;
const troca = nova => { corA = corB; cor = nova; corB = linear(nova.hex); onda = calmo ? 2 : -.02; };
const doLink = texto => {
const m = /#(\d+)-(\d+)-(\d+)-(\d+)-(\d+)(?:-([a-z-]+))?$/.exec(texto);
if (!m) return false;
const novo = {};
CAMPOS.forEach((c, i) => { const e = form.elements[c]; novo[c] = limita(Math.round(+m[i + 1]), +e.min, +e.max); });
muda(novo, cores.find(c => c.id === m[6]));
return true;
};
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
if (calmo) return imprime();
fase('previa');
clearTimeout(inventa.t);
inventa.t = setTimeout(() => { if (modo === 'previa') imprime(); }, 900);
};
form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('input', e => {
clearTimeout(inventa.t);
if (e.target.name === 'cor') { muda({}, cores.find(c => c.campo === e.target)); acorda(); } else { muda({ [e.target.name]: +e.target.value }); tempo = 6; fase('previa'); }
});
if (window.CSS && CSS.supports('-webkit-touch-callout', 'none')) form.querySelectorAll('input[type=range]').forEach(i => {
let puxa = false;
const poe = e => {
const r = i.getBoundingClientRect(), passo = +i.step, f = limita((e.clientX - r.left - 14) / (r.width - 28), 0, 1), v = +i.min + Math.round(f * (i.max - i.min) / passo) * passo;
if (+i.value === v) return;
i.value = v;
i.dispatchEvent(new Event('input', { bubbles: true }));
};
i.addEventListener('pointerdown', e => {
const r = i.getBoundingClientRect(), bola = r.left + 14 + (r.width - 28) * (i.value - i.min) / (i.max - i.min);
puxa = e.pointerType === 'touch' && Math.abs(e.clientX - bola) > 20; // em cima da bolinha o próprio iPhone cuida
if (puxa) { i.setPointerCapture(e.pointerId); poe(e); }
});
i.addEventListener('pointermove', e => { if (puxa) poe(e); });
['pointerup', 'pointercancel'].forEach(n => i.addEventListener(n, () => { puxa = false; }));
});
botao.addEventListener('click', () => { if (modo === 'imprimindo') pressa = 5; else imprime(true); });
acha('[data-vaso-outro]').addEventListener('click', inventa);
const mandar = acha('[data-vaso-mandar]');
if (mandar) mandar.addEventListener('click', async () => {
const url = location.origin + '/vaso/#' + codigo(), texto = mandar.querySelector('span'), antes = texto.dataset.antes || (texto.dataset.antes = texto.textContent);
try {
if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title: 'Olha o vaso que eu montei', url });
await navigator.clipboard.writeText(url);
texto.textContent = 'Link copiado';
} catch (e) { if (e && e.name === 'AbortError') return; texto.textContent = 'Copie o endereço da página'; }
setTimeout(() => { texto.textContent = antes; }, 2600);
});
addEventListener('hashchange', () => { if (dados.link && doLink(location.hash)) imprime(); });
document.querySelectorAll('[data-vaso-pronto]').forEach(a => a.addEventListener('click', e => { // um vaso pronto da prateleira vira ponto de partida
if (!doLink(a.hash)) return;
e.preventDefault();
corA = corB; onda = 2; tempo = 6;
imprime();
raiz.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' });
}));
const avanca = dt => {
let mexe = false;
for (const k in suave) { // a forma vai macia até o valor escolhido
const fim = k === 'dobra' ? 1 : quer[k], d = fim - suave[k];
if (k === 'n' || calmo || Math.abs(d) < .002) suave[k] = fim; else { suave[k] += d * (1 - Math.exp(-dt * (k === 'dobra' ? 7 : 11))); mexe = true; }
}
if (modo === 'imprimindo') {
prog += dt / tempo * (1 + PASSO) * pressa;
const n = Math.min(camadas(), Math.max(1, Math.ceil(prog * camadas())));
botao.style.setProperty('--p', limita(prog, 0, 1).toFixed(3));
rotulo('Camada ' + n.toLocaleString('pt-BR'), ' de ' + camadas().toLocaleString('pt-BR'));
if (prog >= 1 + PASSO) { prog = 2; folga = 14; fase('pronto'); }
mexe = true;
}
if (onda < 1.04) { onda += dt * .9; mexe = true; } else onda = 2;
if (luz < 1) { luz = Math.min(1, luz + dt * 1.8); mexe = true; }
if (!calmo && !solta && !plano) {
if (modo !== 'imprimindo') folga -= dt;
const v = modo === 'imprimindo' ? .10 : .34 * macio(0, 3, folga);
giro += v * dt;
if (v > .001) mexe = true;
}
const alvoCab = modo === 'imprimindo' ? 1 : 0, alvoCheio = modo === 'previa' ? 0 : 1;
if (Math.abs(alvoCab - cabeca) > .004) { cabeca += (alvoCab - cabeca) * (1 - Math.exp(-dt * (alvoCab ? 9 : 2.4))); mexe = true; } else cabeca = alvoCab;
if (calmo) cheio = alvoCheio; else if (Math.abs(alvoCheio - cheio) > .004) { cheio += (alvoCheio - cheio) * (1 - Math.exp(-dt * 9)); mexe = true; } else cheio = alvoCheio;
return mexe;
};
const ondeEsta = () => {
const q = prog / PASSO, t = q - Math.floor(q), v = Math.min(prog, 1), tw = suave.tw * TAU / 360, n = suave.n, R = raios(suave), k = fundura(n) * suave.dobra;
const ph = t * TAU + tw * v, lado = TAU / n, rb = borda(folha(R, n, k, v), ph - lado * Math.round(ph / lado)) - .006, an = t * TAU + giro, c = cabeca;
bico[0] = rb * Math.cos(an) * c + .5 * (1 - c); bico[1] = v * suave.h / 10 + (1 - c) * 2.4; bico[2] = rb * Math.sin(an) * c;
return { q, t, R, n, k, tw };
};
const medida = (cam, R) => {
if (modo !== 'previa') return;
let l = 0;
for (let i = 0; i <= 20; i++) l = Math.max(l, raio(R, i / 20));
const cima = cam.ponto(l + .16, cam.H, 0), baixo = cam.ponto(l + .16, 0, 0);
cota.style.transform = 'translate(' + (cima[0] + tela.offsetLeft).toFixed(1) + 'px,' + (cima[1] + tela.offsetTop).toFixed(1) + 'px)';
cota.style.height = (baixo[1] - cima[1]).toFixed(1) + 'px';
cota.firstElementChild.textContent = quer.h + ' cm';
};
const girar = () => arrastar(tela, (dx, dy) => { giro -= dx * .009; if (!plano) sobe = limita(sobe + dy * .004, .05, .8); folga = 6; acorda(); }, p => { solta = p; acorda(); });
raiz.pose = (novoModo, p, novoGiro, novoSobe, oQue) => {
if (!quadro) return null;
fase(novoModo); so = oQue === true ? 'vaso' : oQue || ''; Object.assign(suave, quer); suave.dobra = 1;
if (p !== undefined) prog = p;
if (novoGiro !== undefined) giro = novoGiro; if (novoSobe !== undefined) sobe = novoSobe;
cabeca = novoModo === 'imprimindo' ? 1 : 0; cheio = novoModo === 'previa' ? 0 : 1; onda = 2; luz = 1; folga = 0;
quadro(.0001, { larg: tela.clientWidth, alt: tela.clientHeight });
const cam = camera(suave.h, sobe, tela.clientWidth, tela.clientHeight, alvo, tela), onde = (...q) => [...cam.ponto(...q), cam.escala(...q)];
return { mesa: [...onde(0, 0, 0), cam.mesa], barra: onde(0, bico[1], bico[2]), cabecote: onde(...bico) };
};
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
uniform vec4 uG;uniform vec2 uK,uQ;uniform vec3 uOlho,uCorA,uCorB,uBico;uniform float uOnda,uCalor,uE,uLinhas;
void main(){
vec3 olho=vec3(uOlho.x,uOlho.y*uE,uOlho.z),V=normalize(olho-vP),N=normalize(vN);
float sai=1.;
if(uE<0.){vec2 i=olho.xz+(vP.xz-olho.xz)*(olho.y/(olho.y-vP.y));if(max(abs(i.x),abs(i.y))>${MESA})discard;sai=.30*exp(-vP.y*3.6);if(sai<.01)discard;}
float parede=step(vT,.5),dentro=vD.z,f=vP.y*uLinhas,w=fwidth(f),x=fract(f)-.5,k=parede*clamp(1.45-w*2.1,0.,1.);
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
in vec2 vX;in float vS;out vec4 o;uniform vec3 uBico;uniform float uCalor,uCheio,uSo;uniform sampler2D uT;
float ln(float x){float f=abs(fract(x-.5)-.5)/fwidth(x);return 1.-sv(.1,1.1,f);}
void main(){
vec2 d=abs(vX)-${MESA}+.11;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-.11,w=fwidth(sd),r=length(vX);
vec3 c=vec3(.150,.047,.098)*(1.22-.36*r)+vec3(.10,.055,.09)*exp(-dot(vX-vec2(-.7,.5),vX-vec2(-.7,.5))*.9);
c+=vec3(.36,.22,.38)*max(ln(vX.x*3.125),ln(vX.y*3.125))*.115;
c+=vec3(.50,.32,.52)*sv(w*1.6,0.,abs(sd+.045))*.22;
float an=atan(vX.y,vX.x)-uK.y,t=TAU/uG.x,b=borda(folha(0.),an-t*floor(an/t+.5));
float som=max(vS*.80,sv(b+.20,b-.03,r)*.88)*uCheio;
if(uSo>.5){som=max(vS*.62,sv(b+.16,b-.02,r)*.80)*sv(.02,-.35,sd);o=vec4(vec3(.055,.012,.035)*som,som);return;}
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
const montar = async (g, troca) => {
const P = await compilar(g, { vaso: [CORPO, PLASTICO], fan: [CORPO, FANTASMA], chao: [CHAO_V, CHAO_F], metal: [METAL_V, METAL_F] });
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
const CLARO = [g.ONE, g.ONE], NORMAL = [g.ONE, g.ONE_MINUS_SRC_ALPHA];
quadro = (dt, { larg, alt }) => {
const mexe = avanca(dt), cam = camera(suave.h, sobe, larg, alt, alvo, tela), { H, f, prop, oy, cs, sn, olho, ver } = cam, perto = 2, longe = 40;
const col = (e, w) => [f / prop * e[0], f * e[1] - oy * e[2], (longe + perto) / (perto - longe) * e[2] + (w ? 2 * longe * perto / (perto - longe) : 0), -e[2]];
const VP = new Float32Array([...col([1, 0, 0]), ...col([0, cs, sn]), ...col([0, -sn, cs]), ...col(ver(0, 0, 0), 1)]);
const { q, R, n, k, tw } = ondeEsta(), c = cabeca;
const comum = { uVP: VP, uF: R, uG: [n, tw, H, .0126], uK: [k, giro], uQ: [modo === 'previa' ? 0 : q, PASSO], uOlho: olho, uBico: bico, uCalor: so === 'mesa' ? 0 : modo === 'imprimindo' ? c : c * c * .6,
uCorA: corA, uCorB: corB, uOnda: onda, uCheio: so === 'mesa' ? 0 : cheio, uT: 0, uE: 1, uFan: 0, uSo: so === 'vaso' ? 1 : 0, uLinhas: so ? 66 : 42, uCorte: [-1, 0], uPos: [0, 0, 0], uVis: 1, uForca: 1 };
g.viewport(0, 0, tela.width, tela.height);
g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex);
g.blendFunc(...NORMAL); g.disable(g.CULL_FACE);
const mesa = !so || so === 'mesa', solido = modo !== 'previa' && (!so || so === 'vaso');
if (mesa) { usar(g, P.metal, comum, { uCalor: 0 }); g.bindVertexArray(mBei); g.drawArrays(g.TRIANGLES, 0, beira.length / 7); }
g.depthMask(false);
if (mesa || so === 'vaso') { usar(g, P.chao, comum); g.bindVertexArray(chao); g.drawElements(g.TRIANGLES, mi.length, g.UNSIGNED_SHORT, 0); }
g.enable(g.CULL_FACE);
if (solido && !so) {
g.disable(g.DEPTH_TEST); g.blendFunc(...CLARO); g.frontFace(g.CW);
usar(g, P.vaso, comum, { uE: -1 }); g.bindVertexArray(vaso); g.drawElementsInstanced(g.TRIANGLES, soParede, g.UNSIGNED_SHORT, 0, n);
g.blendFunc(...NORMAL); g.enable(g.DEPTH_TEST);
}
g.depthMask(true); g.frontFace(g.CCW);
const vis = Math.min(1, c * 1.5);
g.disable(g.CULL_FACE);
if (c > .01 && (!so || so === 'barra')) { usar(g, P.metal, comum, { uPos: [0, bico[1], bico[2]], uVis: vis, uCorte: [1.95, .7] }); g.bindVertexArray(mBar); g.drawArrays(g.TRIANGLES, 0, barra.length / 7); }
g.enable(g.CULL_FACE);
if (solido) { usar(g, P.vaso, comum); g.bindVertexArray(vaso); g.drawElementsInstanced(g.TRIANGLES, idx.length, g.UNSIGNED_SHORT, 0, n); }
g.disable(g.CULL_FACE);
if (modo !== 'pronto' && !so) {
g.depthMask(false); g.blendFunc(...CLARO);
usar(g, P.fan, comum, { uFan: 1, uForca: (modo === 'previa' ? .78 : .30) * luz }); g.bindVertexArray(fan); g.drawElementsInstanced(g.TRIANGLES, soParede, g.UNSIGNED_SHORT, 0, n);
g.depthMask(true);
}
g.blendFunc(...NORMAL);
if (c > .01 && (!so || so === 'cabecote')) { usar(g, P.metal, comum, { uPos: bico, uVis: vis }); g.bindVertexArray(mCab); g.drawArrays(g.TRIANGLES, 0, cab.length / 7); }
medida(cam, R);
return mexe || solta;
};
acorda = animar(tela, quadro, false, troca);
girar();
raiz.classList.add('viva');
acorda();
};
const semPlaca = () => {
const folha = tela.cloneNode(false), x = folha.getContext('2d'), cena = document.createElement('div'); // canvas que já pediu WebGL não aceita outro desenho
if (!x) return;
cena.className = tela.className; // a cena fica no lugar do canvas, com o mesmo tamanho e o mesmo recorte
folha.className = 'palco__folha';
tela.replaceWith(cena);
tela = cena;
plano = true; sobe = .245;
const peca = {};
['mesa', 'barra', 'cabecote'].forEach(n => {
const i = peca[n] = new Image();
i.className = 'palco__peca'; i.alt = ''; i.decoding = 'async'; i.src = dados[n].url;
});
const poe = (n, cam, onde, alto) => {
const d = dados[n], e = cam.escala(...onde) / d.px, p = cam.ponto(...onde), y = alto ? alto / d.alto : e;
peca[n].style.transform = 'translate(' + (p[0] - d.x * e).toFixed(1) + 'px,' + (p[1] - d.y * y).toFixed(1) + 'px) scale(' + e.toFixed(4) + ',' + y.toFixed(4) + ')';
};
const brilho = document.createElement('i'), fio = document.createElement('i'), p = pintor(), guardado = document.createElement('canvas'), y = guardado.getContext('2d');
brilho.className = 'palco__brilho'; // o calor do bico na mesa, nas primeiras camadas
fio.className = 'palco__fio'; // o filamento, na cor do vaso
cena.append(peca.mesa, peca.barra, brilho, folha, fio, peca.cabecote);
let forma = '', fitas = 0, frias = 0, ultima = '', subiu = 0, grosso = false;
quadro = (dt, { larg, alt }) => {
const antes = onda, mexe = avanca(dt), cam = camera(suave.h, sobe, larg, alt, alvo, tela), { q, R, n, k, tw } = ondeEsta(), d = folha.width / larg;
const agora = [folha.width, larg, alt, cam.px, giro, ...CAMPOS.map(c => suave[c]), suave.dobra].map(v => v.toFixed(3)).join() + (calmo ? cor.id : ''); // sem movimento, a cor troca de uma vez
const nova = agora !== forma, trocou = modo !== ultima, passo = solta && nova ? 2 : 1, cores = v => v < onda ? corB : corA;
if (nova) { p.prepara(n, k, tw, R, giro, cam); forma = agora; }
if (antes < 0) subiu = 0; // a cor nova começa a subir
const limpa = c => { c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, larg, alt); p.em(c); };
if (modo === 'previa') {
if (nova || trocou || luz < 1) { limpa(x); p.fantasma(.95 * luz); }
} else if (modo === 'imprimindo') {
const volta = Math.min(VOLTAS - 1, Math.floor(q)), frio = Math.max(0, volta - 4), recomeca = nova || trocou || volta < fitas - 1 || (grosso && !solta);
let tudo = recomeca;
if (recomeca) {
if (guardado.width !== folha.width || guardado.height !== folha.height) { guardado.width = folha.width; guardado.height = folha.height; }
limpa(y); p.fantasma(.42); fitas = frias = 0;
}
p.em(y);
if (frio && !frias) p.fundoDoVaso(cores(0), q);
if (volta + 1 > fitas) { p.sombra(fitas, volta + 1); fitas = volta + 1; tudo = true; }
if (frio > frias) { p.camadas(frias * 2, frio * 2, cores, q, passo); frias = frio; }
const sobeCor = Math.min(frias * 2, Math.floor(onda * p.C));
if (onda < 1.1 && sobeCor > subiu) { p.camadas(subiu, sobeCor, () => corB, undefined, 1, true); subiu = sobeCor; tudo = true; }
p.em(x);
const [cima, baixo] = tudo ? [0, alt] : p.faixa(frio * 2, volta * 2 + 2), h = Math.min(guardado.height, Math.ceil(baixo * d)), c0 = Math.max(0, Math.floor(cima * d));
x.setTransform(1, 0, 0, 1, 0, 0);
x.clearRect(0, c0, folha.width, h - c0);
x.drawImage(guardado, 0, c0, folha.width, h - c0, 0, c0, folha.width, h - c0);
x.setTransform(d, 0, 0, d, 0, 0);
if (!frio) p.fundoDoVaso(cores(0), q);
p.camadas(frio * 2, volta * 2 + 2, cores, q, passo);
p.beirada(cores(q * PASSO), q);
} else if (nova || trocou || (antes < 1.1 && onda > 1.1) || (grosso && !solta)) {
limpa(x); p.sombra(0, VOLTAS); p.fundoDoVaso(corB); p.camadas(0, p.C, cores, undefined, passo); p.beirada(cores(1));
} else if (onda < 1.1) { // a cor nova sobe pela frente do vaso pronto
const ate = Math.min(p.C, Math.floor(onda * p.C));
if (ate > subiu) { p.camadas(subiu, ate, () => corB, undefined, 1, true); subiu = ate; }
}
if (nova || trocou || !solta) grosso = passo > 1; // enquanto gira, desenha mais grosso; ao soltar, refaz fino
ultima = modo;
poe('mesa', cam, [0, 0, 0], cam.mesa);
peca.mesa.style.opacity = 1;
const vis = Math.min(1, cabeca * 1.5).toFixed(2);
peca.cabecote.style.opacity = peca.barra.style.opacity = fio.style.opacity = vis;
const calor = modo === 'imprimindo' ? cabeca / (1 + 100 * bico[1] * bico[1]) : 0;
brilho.style.opacity = calor.toFixed(2);
if (calor > .01) { const a = cam.ponto(bico[0], 0, bico[2]), e = cam.px / 100; brilho.style.transform = 'translate(' + (a[0] - 60).toFixed(1) + 'px,' + (a[1] - 60).toFixed(1) + 'px) scale(' + e.toFixed(3) + ',' + (e * cam.mesa / cam.px / 2.56).toFixed(3) + ')'; }
if (vis > 0) {
poe('barra', cam, [0, bico[1], bico[2]]); poe('cabecote', cam, bico);
const a = cam.ponto(bico[0], bico[1] + .75, bico[2]);
fio.style.transform = 'translate(' + a[0].toFixed(1) + 'px,' + a[1].toFixed(1) + 'px) scale(' + (cam.escala(...bico) / 200).toFixed(3) + ')';
}
medida(cam, R);
return mexe || solta;
};
acorda = animar(folha, quadro, true);
girar();
raiz.classList.add('viva');
acorda();
};
const ligar = () => {
const g = abrirGL(tela);
if (!g) return semPlaca();
const troca = () => {
if (plano) return;
semPlaca();
const solta = g.getExtension('WEBGL_lose_context');
if (solta) solta.loseContext(); // libera a memória da placa
};
tela.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => { if (g.isContextLost()) troca(); }, 3000); });
tela.addEventListener('webglcontextrestored', () => { if (!plano) montar(g, troca).catch(troca); }, { once: true });
montar(g, troca).catch(e => { console.warn(e); troca(); });
};
CAMPOS.forEach(c => { quer[c] = +form.elements[c].value; });
if (!dados.link || !doLink(location.hash)) mostra();
Object.assign(suave, quer, { dobra: 1 }); // os dois desenhos partem daqui: sem isto a forma sai vazia e nada aparece
imprime();
requestAnimationFrame(() => setTimeout(ligar, 0));
}
})();
