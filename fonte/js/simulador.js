/* Lilla em 3D: simulador de faixa de preço.
   As faixas vêm prontas do build (fonte/dados/faixas.json). Aqui só se escolhe a combinação e a quantidade. */
(function () {
  'use strict';
  var fonte = document.getElementById('dados-simulador');
  if (!fonte) return;
  var D = JSON.parse(fonte.textContent);
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var inteiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0, maximumFractionDigits: 0 });
  var centavos = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function preco(coef, n) {
    var bruto = n < D.qd ? coef[0] + coef[1] * n : coef[2] + coef[3] * n;
    return Math.max(D.minimo, Math.ceil(bruto / D.arred - 1e-9) * D.arred);
  }

  document.querySelectorAll('[data-simulador]').forEach(function (raiz) {
    var form = raiz.querySelector('form');
    var qtd = form.elements.qtd;
    var saida = {
      valor: raiz.querySelector('[data-sim-valor]'),
      unidade: raiz.querySelector('[data-sim-unidade]'),
      nota: raiz.querySelector('[data-sim-nota]'),
      wa: raiz.querySelector('[data-sim-wa]')
    };
    var numero = saida.wa.getAttribute('href').split('?')[0];
    var barra = raiz.querySelector('[data-sim-barra]');
    var barraValor = raiz.querySelector('[data-sim-barra-valor]');
    var resultado = raiz.querySelector('.sim__resultado');
    var ultimo = '';

    function marcar(nome, valor) {
      var opcao = form.querySelector('input[name="' + nome + '"][value="' + valor + '"]');
      if (opcao) opcao.checked = true;
    }
    marcar('tamanho', raiz.getAttribute('data-tamanho'));
    marcar('material', raiz.getAttribute('data-material'));
    marcar('cores', raiz.getAttribute('data-cores'));
    qtd.value = raiz.getAttribute('data-qtd') || '1';

    function escolhido(nome) {
      var opcao = form.querySelector('input[name="' + nome + '"]:checked');
      return opcao ? opcao.value : null;
    }
    function quantidade() {
      var n = parseInt(qtd.value, 10);
      if (!isFinite(n) || n < 1) n = 1;
      return Math.min(n, 500);
    }

    function calcular() {
      var t = escolhido('tamanho'), m = escolhido('material'), c = escolhido('cores');
      if (!t || !m || !c) return;
      var n = quantidade();
      var faixa = D.c[t + '|' + m + '|' + c];
      var a = preco(faixa[0], n), b = preco(faixa[1], n);
      var texto = a === b ? inteiro.format(a) : inteiro.format(a) + ' a ' + inteiro.format(b);
      saida.valor.textContent = texto;
      if (barraValor) barraValor.textContent = texto;
      if (ultimo && texto !== ultimo && saida.valor.animate && !calmo) {
        saida.valor.animate([{ opacity: 0.35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease' });
      }
      ultimo = texto;
      saida.unidade.textContent = n > 1
        ? (a === b ? 'Cada peça sai por ' + centavos.format(a / n) : 'Cada peça sai entre ' + centavos.format(a / n) + ' e ' + centavos.format(b / n))
        : '1 peça';
      var notas = [];
      if (D.minimo > 0 && a === D.minimo) notas.push('O pedido mínimo é de ' + inteiro.format(D.minimo) + '.');
      if (n >= D.qd) notas.push('Com ' + D.qd + ' ou mais peças iguais, já entra o desconto de quantidade.');
      else if (n >= 5) notas.push('A partir de ' + D.qd + ' peças iguais, o preço de cada uma cai.');
      saida.nota.textContent = notas.join(' ');

      var tam = D.tam[t];
      var resumo = 'peça ' + tam.rotulo.toLowerCase() + ' (até ' + tam.ate + ' cm), ' + D.mat[m] + ', ' +
        (c === '1' ? '1 cor' : '2 a 4 cores') + ', ' + n + (n > 1 ? ' unidades' : ' unidade');
      var msg = 'Olá! Vim pelo site da Lilla em 3D e fiz uma simulação: ' + resumo + '. Deu ' +
        (a === b ? inteiro.format(a) : 'entre ' + inteiro.format(a) + ' e ' + inteiro.format(b)) +
        '. Quero um orçamento.';
      saida.wa.href = numero + '?text=' + encodeURIComponent(msg);
      raiz.querySelectorAll('[data-passo="-1"]').forEach(function (b) { b.disabled = n <= 1; });
    }

    raiz.querySelectorAll('[data-passo]').forEach(function (botao) {
      botao.addEventListener('click', function () {
        qtd.value = Math.max(1, Math.min(500, quantidade() + Number(botao.getAttribute('data-passo'))));
        calcular();
      });
    });
    form.addEventListener('change', function (e) {
      if (e.target === qtd) qtd.value = quantidade();
      calcular();
    });
    form.addEventListener('input', calcular);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    calcular();

    /* No celular, enquanto a pessoa mexe nas opções, uma barra embaixo mostra a faixa */
    if (barra && resultado && 'IntersectionObserver' in window) {
      var formVisivel = false, resultadoVisivel = false;
      var atualizarBarra = function () { barra.classList.toggle('ativa', formVisivel && !resultadoVisivel && window.innerWidth < 960); };
      new IntersectionObserver(function (e) { formVisivel = e[0].isIntersecting; atualizarBarra(); }, { rootMargin: '0px 0px -25% 0px' }).observe(form);
      new IntersectionObserver(function (e) { resultadoVisivel = e[0].isIntersecting; atualizarBarra(); }, { threshold: 0.35 }).observe(resultado);
      raiz.querySelector('[data-sim-ver]').addEventListener('click', function () { resultado.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    }
  });
})();
