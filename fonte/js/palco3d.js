/* Lilla em 3D: base dos desenhos em 3D (vaso e chaveiro). WebGL2 puro, sem biblioteca.
   O build junta este arquivo com vaso.js e com chaveiro.js, dentro de uma função só. */

const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const linear = hex => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
const limita = (x, a, b) => Math.min(b, Math.max(a, x));
const macio = (a, b, x) => { x = limita((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* Aparelho sem placa de vídeo desenha 3D no processador e trava a página. Nele nada se anima sozinho:
   fica a imagem parada, e o desenho só liga (aceitaLento) quando a pessoa mexe. */
const abrirGL = (tela, aceitaLento) => {
  const g = tela.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: !aceitaLento });
  if (!g || aceitaLento) return g;
  const info = g.getExtension('WEBGL_debug_renderer_info');
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER)) ? null : g;
};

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
