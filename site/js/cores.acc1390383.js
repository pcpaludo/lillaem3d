/* Lilla em 3D: a peça que muda de cor na página inicial.
   O arquivo de cada peça guarda só a luz e a sombra dela, em cinza. A cor entra aqui, com a mesma
   conta de fonte/ferramentas/estudio/tons.py, e a peça se imprime de novo de baixo para cima. */
(function () {
  'use strict';
  var raiz = document.querySelector('[data-vitrine]');
  if (!raiz) return;
  var tela = raiz.querySelector('canvas');
  var ctx = tela.getContext && tela.getContext('2d');
  if (!ctx) return;
  var cena = raiz.querySelector('.vitrine__cena');
  var fundo = raiz.querySelector('.vitrine__fundo');
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = tela.width, TETO = 1.12, CAMADAS = 48;
  var luzes = {}, vez = 0, quadro = 0, mostrada = '', mexeu = false;

  function lin(v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function srgb(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; }
  function nova() { var c = document.createElement('canvas'); c.width = c.height = N; return c; }
  function marcada(nome) { return raiz.querySelector('input[name="' + nome + '"]:checked'); }

  /* A luz de cada peça só é baixada quando a pessoa chega na seção ou escolhe a peça */
  function luz(peca) {
    var id = peca.value;
    if (!luzes[id]) {
      luzes[id] = new Promise(function (ok, erro) {
        var img = new Image();
        img.onload = function () {
          var c = nova().getContext('2d', { willReadFrequently: true });
          c.drawImage(img, 0, 0, N, N);
          ok(c.getImageData(0, 0, N, N).data);
        };
        img.onerror = function () { delete luzes[id]; erro(); };
        img.src = peca.getAttribute('data-luz');
      });
    }
    return luzes[id];
  }
  function chao(peca) {
    return new Promise(function (ok) {
      var img = new Image();
      img.onload = img.onerror = function () { ok(img.src); };
      img.src = peca.getAttribute('data-fundo');
    });
  }

  /* 256 tons de cinza viram 256 tons da cor pedida */
  function pintar(dados, hex) {
    var t = [];
    for (var k = 0; k < 3; k++) {
      var cor = lin(parseInt(hex.substr(1 + k * 2, 2), 16) / 255) * 0.97 + 0.012;
      t[k] = new Uint8ClampedArray(256);
      for (var i = 0; i < 256; i++) {
        var s = lin(i / 255) * TETO;
        t[k][i] = srgb(cor * s + 0.045 * Math.pow(Math.min(1, s), 6)) * 255;
      }
    }
    var c = nova(), x = c.getContext('2d'), saida = x.createImageData(N, N), d = saida.data;
    for (var p = 0; p < dados.length; p += 4) {
      if (!dados[p + 3]) continue;
      d[p] = t[0][dados[p]]; d[p + 1] = t[1][dados[p]]; d[p + 2] = t[2][dados[p]]; d[p + 3] = dados[p + 3];
    }
    x.putImageData(saida, 0, 0);
    return c;
  }

  function imprimir(peca, trocouPeca) {
    cancelAnimationFrame(quadro);
    var antes = nova();
    if (!trocouPeca) antes.getContext('2d').drawImage(tela, 0, 0);
    function ate(y) {
      ctx.clearRect(0, 0, N, N);
      if (y < N) ctx.drawImage(antes, 0, 0, N, N - y, 0, 0, N, N - y);
      if (y > 0) ctx.drawImage(peca, 0, N - y, N, y, 0, N - y, N, y);
    }
    if (calmo) { ate(N); return; }
    var inicio = null;
    cena.classList.add('imprimindo');
    quadro = requestAnimationFrame(function passo(agora) {
      if (inicio === null) inicio = agora;
      var p = Math.min(1, (agora - inicio) / 1100);
      var y = Math.round(Math.ceil(p * CAMADAS) / CAMADAS * N);
      ate(y);
      cena.style.setProperty('--linha', (100 - y / N * 100) + '%');
      if (p < 1) quadro = requestAnimationFrame(passo); else cena.classList.remove('imprimindo');
    });
  }

  function atualizar(semImprimir) {
    var peca = marcada('peca'), cor = marcada('cor'), minha = ++vez;
    var na = 'na cor ' + cor.getAttribute('data-na');
    raiz.querySelector('[data-vitrine-nome]').textContent = peca.getAttribute('data-nome');
    raiz.querySelector('[data-vitrine-cor]').textContent = na;
    raiz.querySelector('[data-vitrine-pedir]').textContent = na;
    raiz.querySelector('[data-vitrine-wa]').href = raiz.getAttribute('data-numero') + '?text=' +
      encodeURIComponent('Olá! Vim pelo site da Lilla em 3D e quero ' + peca.getAttribute('data-pedido') + ' ' + na + '. Quanto fica?');
    tela.setAttribute('aria-label', peca.getAttribute('data-nome') + ' ' + na);
    return Promise.all([luz(peca), mostrada === peca.value ? 0 : chao(peca)]).then(function (r) {
      if (minha !== vez) return;
      var trocou = mostrada !== peca.value, pronta = pintar(r[0], cor.value);
      if (trocou) { fundo.src = r[1]; fundo.hidden = false; }
      tela.hidden = false;
      mostrada = peca.value;
      if (semImprimir) { ctx.clearRect(0, 0, N, N); ctx.drawImage(pronta, 0, 0); } else imprimir(pronta, trocou);
    }, function () {});
  }

  raiz.addEventListener('change', function () { mexeu = true; atualizar(false); });
  raiz.addEventListener('submit', function (e) { e.preventDefault(); });

  /* Na primeira vez que aparece, a peça troca de cor sozinha, para mostrar que dá */
  if (!('IntersectionObserver' in window)) return;
  var perto = new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) return;
    perto.disconnect();
    if (mexeu) return;
    atualizar(true).then(function () {
      if (calmo) return;
      var visto = new IntersectionObserver(function (v) {
        if (!v[0].isIntersecting) return;
        visto.disconnect();
        setTimeout(function () {
          var lilas = raiz.querySelector('input[data-na="lilás"]');
          if (!mexeu && lilas) { lilas.checked = true; atualizar(false); }
        }, 900);
      }, { threshold: 0.7 });
      visto.observe(cena);
    });
  }, { rootMargin: '500px 0px' });
  perto.observe(cena);
})();
