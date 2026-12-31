/* Lilla em 3D: a vitrine com a loja aberta. Busca do topo, "Pôr na sacola" direto do cartão, a estante de /pecas/ e o nome escrito em várias peças.
   Entra depois do loja.js e usa window.Lilla. O índice da busca vem de indice_busca(), em fonte/build.py: só o que está publicado. */
(function () {
  'use strict';
  const L = window.Lilla;
  if (!L) return;
  const doc = document, e = L.e, INDICE = __INDICE__;

  /* ---------- procurar: sem acento, por começo de palavra, e todas as palavras têm de bater */
  const limpo = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const LIGA = ['de', 'da', 'do', 'das', 'dos', 'com', 'para', 'pra', 'em', 'um', 'uma', 'no', 'na'];
  INDICE.forEach((p) => { p.n = ' ' + limpo(p.nome); p.t = ' ' + p.tem; });
  function procurar(texto) {
    const todas = limpo(texto).split(' ').filter(Boolean), uteis = todas.filter((x) => x.length > 1 && !LIGA.includes(x));
    /* "cruzes" acha "cruz" e "vasos" acha "vaso" */
    const termos = (uteis.length ? uteis : todas).map((x) => (x.length > 4 ? x.replace(/e?s$/, '') : x));
    if (!termos.length) return [];
    return INDICE.map((p, i) => {
      let pontos = 0;
      for (const x of termos) {
        const n = p.n.startsWith(' ' + x) ? 5 : p.n.includes(' ' + x) ? 4 : p.t.includes(' ' + x) ? 1 : 0;
        if (!n) return null;
        pontos += n;
      }
      return { p, i, pontos };
    }).filter(Boolean).sort((a, b) => b.pontos - a.pontos || a.i - b.i).map((x) => x.p);
  }
  const conta = (n) => n + (n === 1 ? ' peça' : ' peças');
  const paginaDaBusca = (q) => '/pecas/?busca=' + encodeURIComponent(q);

  /* ---------- a busca do topo */
  const busca = doc.querySelector('[data-busca-site]'), topo = doc.getElementById('topo-site');
  if (busca && topo) {
    const campo = busca.querySelector('[role="combobox"]'), lista = busca.querySelector('[role="listbox"]'), caixa = busca.querySelector('[data-busca-caixa]');
    const nada = busca.querySelector('[data-busca-nada]'), aviso = busca.querySelector('[data-busca-aviso]'), lupa = topo.querySelector('.topo__lupa');
    let marcada = -1, relogio = 0;
    const opcoes = () => Array.from(lista.children);
    function fechar() { caixa.hidden = true; campo.setAttribute('aria-expanded', 'false'); marcar(-1); }
    function marcar(i) {
      marcada = i;
      opcoes().forEach((o, k) => { o.setAttribute('aria-selected', k === i ? 'true' : 'false'); if (k === i) o.scrollIntoView({ block: 'nearest' }); });
      if (i < 0) campo.removeAttribute('aria-activedescendant'); else campo.setAttribute('aria-activedescendant', 'busca-op-' + i);
    }
    function sugerir() {
      const q = campo.value.trim();
      if (!limpo(q)) { fechar(); aviso.textContent = ''; return; }
      const achou = procurar(q), mostra = achou.slice(0, 5);
      lista.innerHTML = mostra.map((p, i) => '<li class="busca__op" role="option" aria-selected="false" id="busca-op-' + i + '" data-url="' + p.url + '"><img src="' + p.foto + '" alt="" width="52" height="52" decoding="async"><span class="busca__nome">' + e(p.nome) + '</span> <span class="busca__preco">' + p.preco + '</span></li>').join('')
        + (achou.length > mostra.length ? '<li class="busca__op busca__op--todas" role="option" aria-selected="false" id="busca-op-' + mostra.length + '" data-url="' + e(paginaDaBusca(q)) + '">Ver as ' + conta(achou.length) + '</li>' : '');
      lista.hidden = !achou.length;
      nada.hidden = !!achou.length;
      if (!achou.length) nada.innerHTML = 'Não temos “' + e(q) + '” na estante. <a href="' + e(L.zap('Olá! Procurei no site e não achei: ' + q + '. Vocês fazem?')) + '">Peça no WhatsApp</a>.';
      caixa.hidden = false;
      campo.setAttribute('aria-expanded', achou.length ? 'true' : 'false');
      marcar(-1);
      clearTimeout(relogio);
      relogio = setTimeout(() => { aviso.textContent = achou.length ? conta(achou.length) + (achou.length === 1 ? ' encontrada.' : ' encontradas.') : 'Nenhuma peça encontrada.'; }, 500);
    }
    function abrirBusca(abrir) {
      topo.classList.toggle('buscando', abrir);
      lupa.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      if (abrir) campo.focus(); else fechar();
    }
    lupa.addEventListener('click', () => {
      const menu = topo.querySelector('.topo__menu[aria-expanded="true"]');
      if (menu) menu.click();
      abrirBusca(!topo.classList.contains('buscando'));
    });
    topo.querySelector('.topo__menu').addEventListener('click', () => { if (topo.classList.contains('buscando')) abrirBusca(false); });
    campo.addEventListener('input', sugerir);
    campo.addEventListener('focus', () => { if (campo.value.trim() && caixa.hidden) sugerir(); });
    campo.addEventListener('keydown', (ev) => {
      const n = caixa.hidden ? 0 : lista.children.length;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        if (!n) { if (campo.value.trim()) sugerir(); ev.preventDefault(); return; }
        ev.preventDefault();
        marcar(ev.key === 'ArrowDown' ? (marcada + 2) % (n + 1) - 1 : (marcada + n + 1) % (n + 1) - 1);
      } else if (ev.key === 'Enter' && marcada >= 0 && n) {
        ev.preventDefault();
        location.href = lista.children[marcada].dataset.url;
      } else if (ev.key === 'Escape') {
        if (!caixa.hidden) { ev.preventDefault(); fechar(); } else if (topo.classList.contains('buscando')) { abrirBusca(false); lupa.focus(); } else campo.value = '';
      }
    });
    lista.addEventListener('mousedown', (ev) => ev.preventDefault());
    lista.addEventListener('click', (ev) => { const o = ev.target.closest('[data-url]'); if (o) location.href = o.dataset.url; });
    busca.addEventListener('focusout', (ev) => { if (!busca.contains(ev.relatedTarget)) fechar(); });
    busca.addEventListener('submit', (ev) => { if (!limpo(campo.value)) { ev.preventDefault(); campo.focus(); } });
  }

  /* ---------- o nome lido da sacola começa pelo que está escrito nela: "Sacola 2 itens" */
  const nomear = () => { const n = L.sacola.contar(); if (n) doc.querySelectorAll('[data-abrir-sacola]').forEach((b) => b.setAttribute('aria-label', 'Sacola ' + n + (n === 1 ? ' item' : ' itens') + ', abrir')); };
  L.sacola.mudou(nomear);
  nomear();

  /* ---------- pôr na sacola sem sair da vitrine */
  doc.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-por-direto]');
    if (!b) return;
    const item = Object.assign(JSON.parse(b.dataset.porDireto), { qtd: 1 }), p = L.PRODUTOS[item.slug];
    if (!p) return;
    L.abrirGaveta(L.sacola.por(item) ? p.nome + ' na sacola.' : 'A sacola já tem ' + L.DADOS.maximo + ' de ' + p.nome + '. Acima disso tem desconto: peça o preço no WhatsApp.');
  });

  /* ---------- a estante de /pecas/: prateleira, ordem e busca, tudo no endereço */
  const grade = doc.querySelector('[data-grade]'), filtros = doc.querySelector('[data-estante-filtros]');
  if (grade && filtros) {
    const barra = doc.querySelector('[data-estante-barra]'), contador = doc.querySelector('[data-estante-conta]'), limpar = doc.querySelector('[data-estante-limpar]'), ordem = doc.querySelector('[data-estante-ordem]');
    const plana = doc.querySelector('[data-plana]'), listaPlana = plana.querySelector('ul'), titulo = plana.querySelector('h2'), nada = doc.querySelector('[data-estante-nada]');
    const botoes = Array.from(filtros.querySelectorAll('[data-filtro]')), secoes = Array.from(grade.children);
    const cartoes = [];
    secoes.forEach((s) => s.querySelectorAll('.peca').forEach((el) => cartoes.push({ el, casa: el.parentNode, vaga: el.parentNode.querySelector('.vaga'), grupo: s.dataset.grupo, slug: el.dataset.slug, valor: el.dataset.valor ? Number(el.dataset.valor) : null, novo: el.dataset.novo, vende: el.hasAttribute('data-vende') })));
    const sem = (c, d) => (c.valor === null) - (d.valor === null);
    const ORDENS = {
      novidade: ['Novidades', (c, d) => (d.novo > c.novo) - (d.novo < c.novo)],
      menor: ['Menor preço', (c, d) => sem(c, d) || c.valor - d.valor],
      maior: ['Maior preço', (c, d) => sem(c, d) || d.valor - c.valor],
    };
    const url = new URL(location.href);
    const estado = { grupo: '', ordem: ORDENS[url.searchParams.get('ordem')] ? url.searchParams.get('ordem') : '', busca: (url.searchParams.get('busca') || '').trim().slice(0, 60) };
    const doEndereco = () => { const g = location.hash.slice(1); estado.grupo = botoes.some((b) => b.dataset.filtro === g) ? g : ''; };

    function arrumar(gravar) {
      const achou = estado.busca ? procurar(estado.busca).map((p) => p.s) : null, naHora = estado.grupo === 'comprar';
      const ficam = cartoes.filter((c) => (!estado.grupo || (naHora ? c.vende : c.grupo === estado.grupo)) && (!achou || achou.includes(c.slug)));
      const emLinha = !!(estado.ordem || achou || naHora);
      cartoes.forEach((c) => c.casa.insertBefore(c.el, c.vaga));
      botoes.forEach((b) => b.setAttribute('aria-pressed', b.dataset.filtro === estado.grupo ? 'true' : 'false'));
      if (emLinha) {
        if (achou) ficam.sort((c, d) => achou.indexOf(c.slug) - achou.indexOf(d.slug));
        if (estado.ordem) ficam.sort(ORDENS[estado.ordem][1]);
        ficam.forEach((c) => listaPlana.appendChild(c.el));
        const nomeGrupo = estado.grupo ? botoes.find((b) => b.dataset.filtro === estado.grupo).textContent.trim() : '';
        titulo.textContent = achou ? 'Busca: ' + estado.busca : nomeGrupo || ORDENS[estado.ordem][0];
      }
      secoes.forEach((s) => { s.hidden = emLinha || (!!estado.grupo && s.dataset.grupo !== estado.grupo); });
      grade.hidden = emLinha;
      plana.hidden = !emLinha || !ficam.length;
      nada.hidden = ficam.length > 0;
      if (!ficam.length) nada.querySelector('a').href = L.zap('Olá! Procurei no site e não achei: ' + estado.busca + '. Vocês fazem?');
      limpar.hidden = !achou;
      doc.querySelectorAll('.topo-prateleiras a[href^="/pecas/#"]').forEach((a) => { if (a.hash === '#' + estado.grupo) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      contador.textContent = conta(ficam.length);
      ordem.value = estado.ordem;
      if (gravar) {
        const u = new URL(location.href);
        ['busca', 'ordem'].forEach((k) => { if (estado[k]) u.searchParams.set(k, estado[k]); else u.searchParams.delete(k); });
        u.hash = estado.grupo;
        history.replaceState(null, '', u.pathname + u.search + (estado.grupo ? '#' + estado.grupo : ''));
      }
    }
    filtros.hidden = barra.hidden = false;
    filtros.addEventListener('click', (ev) => { const b = ev.target.closest('[data-filtro]'); if (b) { estado.grupo = b.dataset.filtro; arrumar(true); } });
    ordem.addEventListener('change', () => { estado.ordem = ordem.value; arrumar(true); });
    limpar.addEventListener('click', () => { estado.busca = ''; const c = doc.getElementById('busca-campo'); if (c) c.value = ''; arrumar(true); ordem.focus({ preventScroll: true }); });
    /* quem escolhe a prateleira no menu, lá embaixo da página, volta para o começo da lista */
    window.addEventListener('hashchange', () => { doEndereco(); arrumar(); if (filtros.getBoundingClientRect().top < 62) filtros.scrollIntoView({ block: 'start' }); });
    doEndereco();
    if (estado.busca) { const c = doc.getElementById('busca-campo'); if (c) c.value = estado.busca; }
    arrumar();
  }

  /* ---------- "Grave o nome": escreve uma vez, vê em todas, e o nome vai junto para a página da peça */
  const NOME = 'lilla-nome', guarda = { ler() { try { return sessionStorage.getItem(NOME) || ''; } catch (x) { return ''; } }, por(v) { try { sessionStorage.setItem(NOME, v); } catch (x) { /* só não lembra */ } } };
  const grave = doc.querySelector('[data-grave]');
  if (grave) {
    const campo = grave.elements.nome, dica = grave.querySelector('[data-grave-dica]'), normal = dica.textContent;
    const ver = () => {
      const n = campo.value.normalize('NFC').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().toLocaleUpperCase('pt-BR'), ruins = Array.from(new Set(Array.from(n).filter((c) => !/[A-ZÀÁÂÃÇÉÊÍÓÔÕÚÜ0-9 &.'-]/.test(c))));
      const texto = ruins.length ? 'Não gravamos ' + ruins.slice(0, 3).join(' ') + '. Use letras, números, espaço e & . \' -' : normal;
      if (dica.textContent !== texto) dica.textContent = texto;
      dica.classList.toggle('campo__dica--erro', ruins.length > 0);
      campo.setAttribute('aria-invalid', ruins.length ? 'true' : 'false');
      guarda.por(ruins.length ? '' : n);
      grave.dispatchEvent(new CustomEvent('nome', { detail: { nome: ruins.length ? '' : n, liso: false } }));
    };
    campo.addEventListener('input', ver);
    grave.addEventListener('submit', (ev) => { ev.preventDefault(); campo.blur(); });
    if (!campo.value) campo.value = guarda.ler();
    if (campo.value) ver();
    window.addEventListener('pageshow', () => { if (campo.value) ver(); });
  }
  const compra = doc.querySelector('[data-compra]');
  if (compra && compra.elements.nome && !compra.elements.nome.value && guarda.ler()) {
    compra.elements.nome.value = guarda.ler();
    compra.elements.nome.dispatchEvent(new Event('input', { bubbles: true }));
  }
})();
