/* Lilla em 3D: o chaveiro com nome. A pessoa escreve, escolhe duas cores e vê a peça em camadas de verdade:
   3 mm de base e 2 mm de letra, como sai da impressora. Medidas em milímetros. */

const raiz = document.querySelector('[data-chaveiro]');
if (raiz) {
  const acha = s => raiz.querySelector(s);
  const tela = acha('canvas'), campo = acha('[data-chaveiro-nome]'), pedir = acha('[data-chaveiro-pedir]');
  const dados = JSON.parse(raiz.dataset.chaveiro);
  const NB = 30, NL = 20, ALT = 20, EB = 3, EL = 2, NOME = 50, TAU = Math.PI * 2;
  const escolha = grupo => { const i = raiz.querySelector('input[name=' + grupo + ']:checked'); return { hex: i.value, nome: i.parentNode.textContent.trim().toLowerCase(), na: i.dataset.na }; };
  const limpo = () => campo.value.replace(/\s+/g, ' ').trim();
  let acorda = () => {}, novoNome = () => {}, desenha = false;

  const pede = () => {
    const n = limpo(), b = escolha('base'), l = escolha('letra');
    acha('[data-chaveiro-base]').textContent = b.nome;
    acha('[data-chaveiro-letra]').textContent = l.nome;
    pedir.href = dados.zap + '?text=' + encodeURIComponent('Olá! Vim pelo site da Lilla em 3D e quero chaveiro ' + (n ? 'com o nome "' + n + '"' : 'personalizado') + ', base na cor ' + b.na + ' e letras na cor ' + l.na + '. Quanto fica?');
  };
  raiz.addEventListener('submit', e => e.preventDefault());
  raiz.addEventListener('input', e => {
    pede();
    if (!desenha) ligar(true);
    if (e.target === campo) novoNome(); else acorda();
  });

  const CAMADAS_V = `
in vec2 a;uniform mat4 uM;uniform vec2 uTam;uniform float uSombra;out vec2 vX;flat out float vI;
void main(){
  float i=float(gl_InstanceID);vI=i;
  float z=i<${NB}.?(i+1.)/${NB}.*${EB}.:${EB}.+(i-${NB}.+1.)/${NL}.*${EL}.;
  vX=a*(uSombra>.5?uTam*.5+22.:i<${NB}.?uTam*.5+1.:uTam*vec2(.5,.40));gl_Position=uM*vec4(vX+(uSombra>.5?vec2(3.,-5.):vec2(0)),uSombra>.5?-7.:z,1.);
}`;
  /* O miolo de uma camada fica coberto pela de cima, então só a beirada dela é pintada. */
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
  /* a argola: passa pelo furo. Metade é desenhada antes da peça e metade depois. */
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

  const montar = async (g, leve) => {
    const P = await compilar(g, { camadas: [CAMADAS_V, CAMADAS_F], aro: [ARO_V, ARO_F] });
    const folha = malhaGL(g, P.camadas, [-1, -1, 1, -1, -1, 1, 1, 1], 2, [['a', 2, 0]]);
    const A = 72, B = 14, ap = [], ai = [];
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) ap.push(i / A, j / B);
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const p = i * (B + 1) + j, q = p + B + 1; ai.push(p, q, p + 1, p + 1, q, q + 1); }
    const aro = malhaGL(g, P.aro, ap, 2, [['a', 2, 0]], ai);
    const tex = g.createTexture(), papel = document.createElement('canvas'), x = papel.getContext('2d');
    let larg = 50, alvoLarg = 50, ate = calmo || leve ? NB + NL : 0, ix = -.30, iy = -.60, sx = ix, sy = iy, solta = false, T = 0, folga = 16;

    novoNome = () => {
      const txt = limpo() || campo.placeholder, px = 512, mm = ALT / px, letra = t => '600 ' + t + 'px Fraunces, Georgia, serif';
      x.font = letra(px * .64);
      const cheia = x.measureText(txt).width * mm, corpo = px * .64 * Math.min(1, NOME / cheia), fonte = letra(corpo), tw = Math.min(NOME, cheia); // nome comprido: a letra diminui
      larg = Math.max(32, tw + 17.5);
      papel.width = Math.min(3072, Math.round(larg / mm)); papel.height = px;
      x.fillStyle = '#000'; x.fillRect(0, 0, papel.width, px);
      if ('filter' in x) x.filter = 'blur(2.4px)';
      x.fillStyle = '#fff'; x.font = fonte; x.textBaseline = 'alphabetic';
      const cabe = papel.width * mm / larg;
      x.save(); x.scale(cabe, 1);
      x.fillText(txt, 11 / mm + (larg - 17.5 - tw) / 2 / mm, px * .5 + corpo * .335);
      x.restore();
      g.bindTexture(g.TEXTURE_2D, tex);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, papel);
      g.generateMipmap(g.TEXTURE_2D);
      [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v));
      if (!calmo && !leve) ate = Math.min(ate, NB - 3);
      folga = 12;
      acorda();
    };

    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0);
    const quadro = (dt, { larg: W, alt: H }) => {
      const pula = calmo || leve;
      let mexe = false;
      if (ate < NB + NL) { ate = Math.min(NB + NL, ate + dt * 17); mexe = true; }
      if (pula || Math.abs(larg - alvoLarg) < .05) alvoLarg = larg; else { alvoLarg += (larg - alvoLarg) * Math.min(1, dt * 9); mexe = true; }
      if (!pula && !solta) { T += dt; folga -= dt; if (folga > 0) mexe = true; }
      const bal = pula || solta ? 0 : Math.sin(T * .75) * .11 * macio(0, 2.5, folga);
      const k = pula ? 1 : Math.min(1, dt * 7);
      if (Math.abs(ix + bal - sx) + Math.abs(iy - sy) > .0006) mexe = true;
      sx += (ix + bal - sx) * k; sy += (iy - sy) * k;
      const D = 260, px = Math.min(W / (alvoLarg + 27), H / (ALT + 22)), f = px * 2 * D / H, prop = W / H;
      const ca = Math.cos(sx), sa = Math.sin(sx), cb = Math.cos(sy), sb = Math.sin(sy);
      const R = [ca, sb * sa, -cb * sa, 0, cb, sb, sa, -sb * ca, cb * ca], n = 10, F = 800; // colunas x, y e z
      const col = (a, b, c, w) => [f / prop * a, f * b, (F + n) / (n - F) * c + (w ? 2 * F * n / (n - F) : 0), -c];
      const comum = { uM: new Float32Array([...col(R[0], R[1], R[2]), ...col(R[3], R[4], R[5]), ...col(R[6], R[7], R[8]), ...col(5 * ca * .45, 0, -D, 1)]), uTam: [larg, ALT],
        uAte: ate >= NB + NL ? 999 : ate, uCB: linear(escolha('base').hex), uCL: linear(escolha('letra').hex), uV: [R[2], R[5], R[8]], uT: 0, uSombra: 0 };
      g.viewport(0, 0, tela.width, tela.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex);
      usar(g, P.camadas, comum, { uSombra: 1 }); g.bindVertexArray(folha); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 1);
      const anel = c => { g.enable(g.DEPTH_TEST); g.clear(g.DEPTH_BUFFER_BIT); usar(g, P.aro, comum, { uCima: c }); g.bindVertexArray(aro); g.drawElements(g.TRIANGLES, ai.length, g.UNSIGNED_SHORT, 0); g.disable(g.DEPTH_TEST); };
      const comAro = ate > NB;
      if (comAro) anel(-1);
      usar(g, P.camadas, comum); g.bindVertexArray(folha); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, NB + NL);
      if (comAro) anel(1);
      return mexe || solta;
    };
    acorda = animar(tela, quadro, leve);
    arrastar(tela, (dx, dy) => { ix = limita(ix + dx * .006, -1, 1); iy = limita(iy + dy * .006, -1.1, .05); acorda(); }, p => { solta = p; folga = 8; acorda(); });
    raiz.pose = (a, b, c) => { ix = sx = a; iy = sy = b; ate = c === undefined ? NB + NL : c; folga = 0; T = 0; alvoLarg = larg; quadro(.0001, { larg: tela.clientWidth, alt: tela.clientHeight }); };
    raiz.classList.add('viva');
    novoNome();
    if (document.fonts) document.fonts.load('600 40px Fraunces').then(() => novoNome(), () => {});
  };

  const parado = () => {
    if (acha('.chaveiro__parado')) return;
    const i = new Image();
    i.className = 'chaveiro__parado'; i.alt = ''; i.decoding = 'async'; i.src = dados.parado;
    tela.parentNode.appendChild(i);
  };
  const ligar = aceitaLento => {
    if (desenha) return;
    const g = abrirGL(tela, false) || (aceitaLento && abrirGL(tela, true));
    if (!g) return parado();
    desenha = true;
    tela.addEventListener('webglcontextlost', e => e.preventDefault(), { once: true });
    tela.addEventListener('webglcontextrestored', () => montar(g, !!aceitaLento).catch(parado), { once: true });
    montar(g, !!aceitaLento).then(() => { const p = acha('.chaveiro__parado'); if (p) p.remove(); }, e => { console.warn(e); parado(); });
  };
  pede();
  requestAnimationFrame(() => setTimeout(() => ligar(false), 0));
}
