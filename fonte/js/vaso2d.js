/* Lilla em 3D: o vaso em computador sem placa de vídeo. Desenha num canvas comum, uma fita por vez, de
   baixo para cima, como a impressora: o que vem depois cobre o que veio antes, e quase nada se refaz.
   As luzes e as cores seguem a mesma conta do desenho em 3D. */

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

  /* A luz da fita j. Só muda quando a forma ou o giro mudam, então fica guardada: três números que multiplicam a cor,
     o que não depende da sombra de dentro, o reflexo, e se o pedacinho é visto por dentro. */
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

  /* Até onde a parede já subiu neste ponto da volta, em voltas. O alto é uma espiral, que só desce atrás do bico. */
  const altura = (e, v, q) => { let f = (e / K - .5) / n - tw * v / TAU; f -= Math.floor(f); return Math.floor(q - f) + f; };

  /* Camadas de a até b. tintaDe: cor de cada altura. q: voltas já dadas (sem q, a peça está pronta). p: 2 desenha mais grosso, para girar */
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

  /* A beirada de cima, com a espessura da parede. Durante a impressão ela segue o bico, ainda quente */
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
  /* Do alto da fita b até o pé da fita a: a faixa da tela que essas fitas ocupam */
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
  /* A sombra cresce junto com a peça: cada volta põe a sua, e as de baixo se somam */
  const sombra = (a, b) => naMesa(() => {
    if (a === 0) for (let i = 0; i < 16; i++) mancha(0, 0, 0, 1.01 + i * .026, .042);
    for (let j = a * 2; j < b * 2; j++) { const y = (j + .5) / C * cam.H; mancha(j, .46 * y, -.40 * y, 1 + .10 * y, .015); }
  });

  const risco = (de, passo, ate, forca, larg) => {
    x.beginPath();
    for (let o = de, i = 0; i <= ate; i++, o += passo) if (i) x.lineTo(U[o], V[o]); else x.moveTo(U[o], V[o]);
    x.strokeStyle = 'rgba(206,178,240,' + forca + ')'; x.lineWidth = larg; x.stroke();
  };
  /* A prévia: um anel por centímetro e o desenho das pétalas */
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
