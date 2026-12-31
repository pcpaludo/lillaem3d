/* Lilla em 3D: o nome que a pessoa digita aparece na foto da peça, com a mesma letra e o mesmo tamanho do desenho.
   As contas e as matrizes vêm de fonte/ferramentas/nome/placas.py. */
(function () {
  'use strict';
  document.querySelectorAll('[data-previa]').forEach((figura) => {
    const d = JSON.parse(figura.dataset.previa), tela = figura.querySelector('canvas'), forma = figura.closest('form');
    if (!tela || !tela.getContext || !forma) return;
    const ctx = tela.getContext('2d'), rascunho = document.createElement('canvas'), r = rascunho.getContext('2d');
    let texto = 'SEU NOME', pronta = false, pedido = 0;
    const familia = d.letra === 'cruz' ? '"Letra cruz"' : '"Letra placa"';
    const U = 20; /* pontos por milímetro na hora de escrever: letra pequena demais sai tremida */

    function escrever(c, s, x, y) {
      const m = d.matriz, k = s / U;
      c.setTransform(m[0] * k, m[1] * k, m[2] * k, m[3] * k, m[4] * s, m[5] * s);
      c.fillText(texto, x * U, y * U);
    }
    function preparar(c, s) {
      const n = Array.from(texto).length || 1, alt = Math.min(d.alto, d.largo / n);
      c.font = (d.letra === 'cruz' ? '600 ' : '700 ') + (alt / d.cap * U).toFixed(2) + 'px ' + familia;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
      return s;
    }
    /** A parede da gravação: o que sobra da letra depois de tirar ela mesma um pouco para o lado. */
    function parede(s, dx, dy, cor, vezes) {
      r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, rascunho.width, rascunho.height);
      r.fillStyle = cor; escrever(r, s, 0, 0);
      r.globalCompositeOperation = 'destination-out'; r.fillStyle = '#000'; escrever(r, s, dx, dy);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = 0; i < (vezes || 1); i++) ctx.drawImage(rascunho, 0, 0);
    }

    const PINTAR = {
      /* gravado no próprio marrom: só luz e sombra fazem a letra */
      cruz(s) {
        ctx.fillStyle = 'rgba(214,190,176,.30)'; escrever(ctx, s, .2, .24);
        ctx.fillStyle = '#4C3B38'; escrever(ctx, s, 0, 0);
        parede(s, .95, .8, 'rgba(24,12,10,.42)'); parede(s, .55, .5, 'rgba(24,12,10,.62)'); parede(s, .25, .25, 'rgba(18,8,6,.8)');
        parede(s, -.38, -.3, 'rgba(134,112,102,.75)');
      },
      /* letra branca em relevo sobre o azul */
      onda(s) {
        ctx.fillStyle = 'rgba(0,28,96,.55)'; escrever(ctx, s, .14, .3);
        ctx.strokeStyle = ctx.fillStyle = '#EDF1F6';
        ctx.lineWidth = .3 * U; escrever(ctx, s, 0, 0); ctx.strokeText(texto, 0, 0);
        parede(s, .22, .26, 'rgba(255,255,255,.9)'); parede(s, -.2, -.24, 'rgba(168,186,214,.7)');
      },
      /* letra roxa em relevo sobre a tampa branca */
      estojo(s) {
        ctx.fillStyle = 'rgba(255,255,255,.95)'; escrever(ctx, s, .1, .5);
        ctx.fillStyle = '#7E5FA6'; escrever(ctx, s, 0, .22);
        ctx.strokeStyle = ctx.fillStyle = '#4A2779'; ctx.lineWidth = .3 * U; escrever(ctx, s, 0, 0); ctx.strokeText(texto, 0, 0);
        parede(s, .1, .42, 'rgba(38,20,62,.6)');
      },
    };

    function pintar() {
      pedido = 0;
      const larg = figura.clientWidth;
      if (!larg || !pronta) return;
      const ponto = Math.min(window.devicePixelRatio || 1, 3), W = Math.round(Math.min(larg * ponto, d.larg * 1.4)), H = Math.round(W * d.alt / d.larg);
      if (tela.width !== W || tela.height !== H) { tela.width = rascunho.width = W; tela.height = rascunho.height = H; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      if (!texto) return;
      preparar(ctx, 0); preparar(r, 0);
      PINTAR[d.peca](W / d.larg);
    }
    const marcar = () => { if (!pedido) pedido = requestAnimationFrame(pintar); };

    forma.addEventListener('nome', (ev) => { texto = ev.detail.liso ? '' : ev.detail.nome || 'SEU NOME'; marcar(); });
    window.addEventListener('resize', marcar);
    const usar = () => { pronta = true; marcar(); };
    if (document.fonts && document.fonts.load) document.fonts.load((d.letra === 'cruz' ? '600' : '700') + ' 40px ' + familia, 'AÃ').then(usar, usar); else usar();
    /* loja.js avisou o nome antes deste arquivo chegar */
    const campo = forma.elements.nome, liso = forma.elements.liso;
    if (liso && liso.checked) texto = ''; else if (campo && campo.value) texto = campo.value.replace(/\s+/g, ' ').trim().toLocaleUpperCase('pt-BR') || texto;
  });
})();
