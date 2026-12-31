/* Lilla em 3D: menu, filtro da estante, comparador, campo da ideia e pedido que abrem o WhatsApp. */
(function () {
  'use strict';
  var doc = document;
  var temObservador = 'IntersectionObserver' in window;
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Topo: linha embaixo quando a página rola. Na abertura ele é escuro como o palco; passou o palco,
     volta ao lilás do resto do site. */
  var topo = doc.querySelector('.topo');
  function marcarRolagem() { if (topo) topo.classList.toggle('rolou', window.scrollY > 8); }
  marcarRolagem();
  window.addEventListener('scroll', marcarRolagem, { passive: true });
  if (temObservador && doc.querySelector('.topo--noite')) new IntersectionObserver(function (e) {
    topo.classList.toggle('topo--noite', e[e.length - 1].isIntersecting);
  }, { rootMargin: '-78px 0px 0px 0px' }).observe(doc.querySelector('.palco'));

  /* Menu do celular */
  var botaoMenu = doc.querySelector('.topo__menu');
  var menu = doc.getElementById('menu-movel');
  function abrirMenu(abrir) {
    botaoMenu.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    menu.hidden = !abrir;
    topo.classList.toggle('aberto', abrir);
  }
  if (botaoMenu && menu) {
    botaoMenu.addEventListener('click', function () { abrirMenu(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) abrirMenu(false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { abrirMenu(false); botaoMenu.focus(); }
    });
    /* Toque fora só fecha o menu: não abre o link ou o botão que estava embaixo */
    var toqueFora = false;
    doc.addEventListener('pointerdown', function (e) { toqueFora = !menu.hidden && !topo.contains(e.target); if (toqueFora) abrirMenu(false); }, true);
    doc.addEventListener('click', function (e) { if (toqueFora) { toqueFora = false; e.preventDefault(); e.stopPropagation(); } }, true);
    topo.addEventListener('focusout', function (e) { if (!menu.hidden && e.relatedTarget && !topo.contains(e.relatedTarget)) abrirMenu(false); });
  }

  /* Filtro da estante em /pecas/, com endereço próprio (#comprar, #fe, #casa, #mesa, #presente, #medida) */
  var filtros = doc.querySelector('[data-filtros]');
  var grade = doc.querySelector('[data-grade]');
  if (filtros && grade) {
    var aviso = doc.querySelector('[data-filtro-aviso]');
    var botoes = Array.prototype.slice.call(filtros.querySelectorAll('[data-filtro]'));
    var itens = Array.prototype.slice.call(grade.children);
    var filtrar = function (grupo, gravar) {
      if (!botoes.some(function (b) { return b.getAttribute('data-filtro') === grupo; })) grupo = '';
      var total = 0, atual;
      botoes.forEach(function (b) {
        var sim = b.getAttribute('data-filtro') === grupo;
        b.setAttribute('aria-pressed', sim ? 'true' : 'false');
        if (sim) atual = b;
      });
      var loja = grupo === 'comprar';
      itens.forEach(function (li) {
        /* "Compra no site" atravessa as prateleiras: em cada uma ficam só as peças que vendem por aqui */
        var n = 0, vaga = li.querySelector('.vaga');
        Array.prototype.forEach.call(li.querySelectorAll('.peca'), function (c) { c.hidden = loja && !c.hasAttribute('data-vende'); if (!c.hidden) n++; });
        if (vaga) vaga.hidden = loja;
        var mostrar = n > 0 && (!grupo || loja || li.getAttribute('data-grupo') === grupo);
        li.hidden = !mostrar;
        if (mostrar) total += n;
      });
      if (gravar) {
        history.replaceState(null, '', grupo ? '#' + grupo : location.pathname);
        if (aviso) aviso.textContent = total + (total === 1 ? ' peça' : ' peças') + ' em ' + atual.textContent.trim();
      }
    };
    filtros.hidden = false;
    filtros.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filtro]');
      if (b) filtrar(b.getAttribute('data-filtro'), true);
    });
    window.addEventListener('hashchange', function () { filtrar(location.hash.slice(1), false); });
    if (location.hash) filtrar(location.hash.slice(1), false);
  }

  /* O vão vazio: o que a pessoa escreve aparece na etiqueta e vira a mensagem do WhatsApp */
  doc.querySelectorAll('[data-ideia]').forEach(function (form) {
    var campo = form.querySelector('input');
    var secao = form.closest('.ideia');
    var espelho = secao.querySelector('[data-ideia-espelho]');
    var chips = Array.prototype.slice.call(secao.querySelectorAll('[data-ideia-chip]'));
    function atualizar() {
      var v = campo.value.trim();
      espelho.textContent = v || 'A sua ideia';
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c.textContent.trim() === v ? 'true' : 'false'); });
    }
    campo.addEventListener('input', atualizar);
    chips.forEach(function (c) {
      c.addEventListener('click', function () { campo.value = c.textContent.trim(); atualizar(); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = campo.value.trim();
      window.location.href = form.getAttribute('action') + '?text=' + encodeURIComponent('Olá! Vim pelo site da Lilla em 3D e quero' + (v ? ': ' + v : ' um orçamento.'));
    });
    atualizar();
  });

  /* Página de peça no celular: barra com preço quando o botão principal sai da tela */
  var barra = doc.querySelector('[data-barra-peca]');
  var comprar = doc.getElementById('comprar');
  if (barra && comprar && temObservador) {
    var noBotao = true, noFim = false;
    var mostrarBarra = function () {
      var ativa = !noBotao && !noFim;
      barra.classList.toggle('ativa', ativa);
      barra.setAttribute('aria-hidden', ativa ? 'false' : 'true');
      barra.querySelector('a').tabIndex = ativa ? 0 : -1;
    };
    new IntersectionObserver(function (e) { noBotao = e[0].isIntersecting; mostrarBarra(); }, { threshold: 0.2 }).observe(comprar);
    doc.querySelectorAll('.ideia, .rodape').forEach(function (el) {
      var dentro = false;
      new IntersectionObserver(function (e) {
        dentro = e[0].isIntersecting; el._dentro = dentro;
        noFim = Array.prototype.some.call(doc.querySelectorAll('.ideia, .rodape'), function (x) { return x._dentro; });
        mostrarBarra();
      }, { rootMargin: '0px 0px -30% 0px' }).observe(el);
    });
  }

  /* Comparador: o projeto vira a peça pronta uma vez, depois a pessoa arrasta como quiser */
  doc.querySelectorAll('[data-comparar]').forEach(function (caixa) {
    var controle = caixa.querySelector('.comparar__controle');
    var mexeu = false;
    function aplicar(v) { caixa.style.setProperty('--pos', v + '%'); }
    function usar(v) {
      mexeu = true;
      controle.value = Math.round(v);
      controle.setAttribute('aria-valuetext', controle.value + '% prévia');
      aplicar(controle.value);
    }
    controle.addEventListener('input', function () { usar(Number(controle.value)); });
    controle.addEventListener('keydown', function () { mexeu = true; });
    /* Arrasto direto na foto: o range nativo do iPhone só responde em cima da bolinha */
    var x0 = null, y0 = 0, arrasta = false;
    function noDedo(e) { var r = caixa.getBoundingClientRect(); return Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)); }
    caixa.addEventListener('pointerdown', function (e) { if (e.button) return; x0 = e.clientX; y0 = e.clientY; arrasta = false; caixa.setPointerCapture(e.pointerId); });
    caixa.addEventListener('pointermove', function (e) {
      if (x0 === null) return;
      if (!arrasta && Math.abs(e.clientX - x0) > 4) arrasta = true;
      if (arrasta) usar(noDedo(e));
    });
    caixa.addEventListener('pointerup', function (e) { if (x0 !== null && !arrasta && Math.abs(e.clientY - y0) < 8) usar(noDedo(e)); x0 = null; });
    caixa.addEventListener('pointercancel', function () { x0 = null; });
    if (calmo || !temObservador || !window.requestAnimationFrame) { aplicar(controle.value); return; }
    function levar(de, ate, tempo, depois) {
      var inicio = null;
      requestAnimationFrame(function quadro(t) {
        if (mexeu) { aplicar(controle.value); return; }
        if (inicio === null) inicio = t;
        var p = Math.min(1, (t - inicio) / tempo);
        var s = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        aplicar((de + (ate - de) * s).toFixed(2));
        if (p < 1) requestAnimationFrame(quadro); else if (depois) setTimeout(depois, 700);
      });
    }
    function comecar() { levar(100, 0, 2400, function () { levar(0, 50, 1300); }); }
    var fotos = Array.prototype.slice.call(caixa.querySelectorAll('img'));
    var obs = new IntersectionObserver(function (entradas) {
      if (!entradas[0].isIntersecting) return;
      obs.disconnect();
      var prontas = Promise.all(fotos.map(function (f) { return f.complete ? 0 : new Promise(function (ok) { f.onload = f.onerror = ok; }); }));
      Promise.race([prontas, new Promise(function (ok) { setTimeout(ok, 4000); })]).then(function () { setTimeout(comecar, 700); });
    }, { threshold: 0.4 });
    obs.observe(caixa);
  });

  /* Monte seu pedido: a mensagem do WhatsApp vai se montando enquanto a pessoa preenche */
  doc.querySelectorAll('[data-pedido]').forEach(function (form) {
    function valor(nome) {
      var campo = form.elements[nome];
      return campo ? String(campo.value || '').trim() : '';
    }
    function montar() {
      var linhas = ['Olá! Vim pelo site da Lilla em 3D e quero um orçamento.'];
      if (valor('text')) linhas.push('O que preciso: ' + valor('text'));
      if (valor('tamanho')) linhas.push('Tamanho: ' + valor('tamanho'));
      if (valor('material')) linhas.push('Material: ' + valor('material'));
      if (valor('cores')) linhas.push('Cores: ' + valor('cores'));
      var qtd = parseInt(valor('qtd'), 10);
      if (qtd > 1) linhas.push('Quantidade: ' + qtd);
      if (valor('prazo')) linhas.push('Pra quando: ' + valor('prazo'));
      if (valor('entrega')) linhas.push('Entrega: ' + valor('entrega'));
      if (valor('ref')) linhas.push('Referência: ' + valor('ref'));
      return form.getAttribute('action') + '?text=' + encodeURIComponent(linhas.join('\n'));
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); window.location.href = montar(); });
  });
})();
