/* Lilla em 3D: menu, carrossel, botões flutuantes e formulário que abre o WhatsApp. */
(function () {
  'use strict';
  var doc = document;

  /* Topo: linha embaixo quando a página rola */
  var topo = doc.querySelector('.topo');
  function marcarRolagem() { if (topo) topo.classList.toggle('rolou', window.scrollY > 8); }
  marcarRolagem();
  window.addEventListener('scroll', marcarRolagem, { passive: true });

  /* Menu do celular */
  var botaoMenu = doc.querySelector('.topo__menu');
  var menu = doc.getElementById('menu-movel');
  function abrirMenu(abrir) {
    if (!botaoMenu || !menu) return;
    botaoMenu.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    menu.hidden = !abrir;
    if (topo) topo.classList.toggle('aberto', abrir);
  }
  if (botaoMenu && menu) {
    botaoMenu.addEventListener('click', function () { abrirMenu(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) abrirMenu(false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { abrirMenu(false); botaoMenu.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1040) abrirMenu(false); });
  }

  /* Carrossel: setas e fim da lista */
  doc.querySelectorAll('[data-setas-de]').forEach(function (setas) {
    var trilho = doc.getElementById(setas.getAttribute('data-setas-de'));
    if (!trilho) return;
    var botoes = setas.querySelectorAll('[data-ir]');
    var itens = trilho.querySelectorAll('.carrossel__item');
    if (!itens.length) return;
    var primeiro = itens[0], ultimo = itens[itens.length - 1];
    botoes[0].disabled = true;
    if ('IntersectionObserver' in window) {
      var observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          var inteiro = e.intersectionRatio > 0.9;
          if (e.target === primeiro) botoes[0].disabled = inteiro;
          if (e.target === ultimo) botoes[1].disabled = inteiro;
        });
      }, { root: trilho, threshold: [0, 0.9, 1] });
      observador.observe(primeiro);
      observador.observe(ultimo);
    }
    botoes.forEach(function (b) {
      b.addEventListener('click', function () {
        var item = trilho.querySelector('.carrossel__item');
        var passo = item ? item.getBoundingClientRect().width + 16 : trilho.clientWidth * 0.8;
        var quantos = Math.max(1, Math.floor(trilho.clientWidth / passo) - 1);
        trilho.scrollBy({ left: Number(b.getAttribute('data-ir')) * passo * quantos, behavior: 'smooth' });
      });
    });
  });

  /* Botão flutuante do WhatsApp: some no topo da página e onde já existe um botão grande */
  var fab = doc.getElementById('fab');
  var voltar = doc.getElementById('voltar-topo');
  if (fab && !('IntersectionObserver' in window)) fab.classList.remove('fora');
  if (fab && 'IntersectionObserver' in window) {
    var visiveis = new Set();
    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) visiveis.add(e.target); else visiveis.delete(e.target); });
      fab.classList.toggle('fora', visiveis.size > 0);
    }, { rootMargin: '0px 0px -30% 0px' });
    doc.querySelectorAll('.hero, .cabeca-pagina, #contato, .chamada, #simulador').forEach(function (el) { observador.observe(el); });
  }
  var rodapeVisivel = false;
  function mostrarVoltar() { if (voltar) voltar.classList.toggle('fora', rodapeVisivel || window.scrollY < window.innerHeight * 1.5); }
  var rodape = doc.querySelector('.rodape');
  if (rodape && voltar && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { rodapeVisivel = e[0].isIntersecting; mostrarVoltar(); }, { rootMargin: '0px 0px -40% 0px' }).observe(rodape);
  }
  window.addEventListener('scroll', mostrarVoltar, { passive: true });
  mostrarVoltar();

  /* Comparador prévia x peça pronta */
  doc.querySelectorAll('[data-comparar]').forEach(function (caixa) {
    var controle = caixa.querySelector('.comparar__controle');
    var mexeu = false;
    function aplicar(v) { caixa.style.setProperty('--pos', v + '%'); }
    controle.addEventListener('input', function () { mexeu = true; aplicar(controle.value); });
    aplicar(controle.value);
    /* Um empurrãozinho, uma vez, para mostrar que dá para arrastar */
    var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calmo || !('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (entradas) {
      if (!entradas[0].isIntersecting) return;
      obs.disconnect();
      setTimeout(function () {
        if (mexeu) return;
        var inicio = null;
        function quadro(t) {
          if (mexeu) return;
          if (inicio === null) inicio = t;
          var p = Math.min(1, (t - inicio) / 1400);
          var v = 50 - 22 * Math.sin(p * Math.PI);
          aplicar(v.toFixed(1));
          if (p < 1) requestAnimationFrame(quadro); else aplicar(controle.value);
        }
        requestAnimationFrame(quadro);
      }, 700);
    }, { threshold: 0.6 });
    obs.observe(caixa);
  });

  /* Monte seu pedido: a mensagem do WhatsApp vai se montando enquanto a pessoa preenche */
  doc.querySelectorAll('[data-pedido]').forEach(function (form) {
    var enviar = form.querySelector('[data-pedido-enviar]');
    if (!enviar) return;
    var numero = enviar.getAttribute('href').split('?')[0];
    function valor(nome) {
      var campo = form.elements[nome];
      if (!campo) return '';
      return String(campo.value || '').trim();
    }
    function montar() {
      var linhas = ['Olá! Vim pelo site da Lilla em 3D e quero um orçamento.'];
      if (valor('ideia')) linhas.push('O que preciso: ' + valor('ideia'));
      if (valor('tamanho')) linhas.push('Tamanho: ' + valor('tamanho'));
      if (valor('material')) linhas.push('Material: ' + valor('material'));
      if (valor('cores')) linhas.push('Cores: ' + valor('cores'));
      var qtd = parseInt(valor('qtd'), 10);
      if (qtd > 1) linhas.push('Quantidade: ' + qtd);
      if (valor('prazo')) linhas.push('Pra quando: ' + valor('prazo'));
      if (valor('entrega')) linhas.push('Entrega: ' + valor('entrega'));
      if (valor('ref')) linhas.push('Referência: ' + valor('ref'));
      if (valor('nome')) linhas.push('Meu nome: ' + valor('nome'));
      enviar.href = numero + '?text=' + encodeURIComponent(linhas.join('\n'));
    }
    form.addEventListener('input', montar);
    form.addEventListener('change', montar);
    form.addEventListener('submit', function (e) { e.preventDefault(); montar(); window.location.href = enviar.href; });
    montar();
  });
})();
