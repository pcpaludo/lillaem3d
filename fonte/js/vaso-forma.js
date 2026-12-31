/* Lilla em 3D: a conta da forma do vaso e da câmera. É a mesma de fonte/ferramentas/vaso/forma.py,
   que faz o arquivo para a impressora. Os dois desenhos (com e sem placa de vídeo) usam daqui.
   Medidas em decímetros: 20 cm de altura são 2.0, e a mesa tem os 25,6 cm da impressora. */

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

/* Gramas e horas do vaso, conferidas no fatiador, a largura em cm e o preço em reais, pela conta do simulador.
   P vem de conta_vaso(), no build. O servidor da loja cobra por esta mesma função. */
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

/* Lente longa, um pouco de cima, com a base do vaso sempre no mesmo lugar do palco */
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
