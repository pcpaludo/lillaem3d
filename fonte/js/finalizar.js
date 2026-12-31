/* Lilla em 3D: fechar o pedido. A pessoa escolhe a entrega, põe os dados e vai pagar.
   O total daqui é conferido de novo no servidor antes de cobrar. */
(function () {
  'use strict';
  const L = window.Lilla, doc = document, caixa = doc.querySelector('[data-fechar-pedido]');
  if (!L || !caixa) return;
  const { sacola, reais, e, digitos, dia, api, DADOS } = L;
  const form = doc.getElementById('fechar'), f = form.elements, $ = (s) => caixa.querySelector(s);
  const vazia = $('[data-vazia]'), cheia = $('[data-cheia]'), opcoesNaTela = $('[data-opcoes]'), endereco = $('[data-endereco]'), erro = $('[data-erro]'), pagar = form.querySelector('[type="submit"]'), rotulo = $('[data-pagar]');
  const RASCUNHO = 'lilla-rascunho';
  let cotacao = null, escolha = '', vez = 0, enviando = false, cepCotado = '';
  /* finalizar-presente.js entra por aqui: o desconto do cupom, o que vai a mais no pedido e o que volta se a página recarregar */
  const X = (L.fechar = { desconto: () => 0, texto: () => '', corpo: [], antes: [], feito: [], rascunho: [], erros: {}, form, caixa, opcao: () => opcao(), repintar: () => pintarResumo(), rascunhar: () => rascunhar() });

  const guardar = (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (x) { /* sem memória: só não lembra */ } };
  const lembrar = (k) => { try { return sessionStorage.getItem(k); } catch (x) { return null; } };
  const retirar = () => f.modo.value === 'retirar';
  const opcao = () => (retirar() ? { tipo: 'retirar', id: 'retirar', nome: 'Retirada', preco: DADOS.sinop.retirar } : cotacao && cotacao.opcoes.find((o) => o.id === escolha));
  const correios = () => !retirar() && !!cotacao && !cotacao.lugar.sinop;

  /* ---------- o resumo */
  function pintarResumo() {
    const v = sacola.ler(), n = sacola.contar(v), sub = sacola.subtotal(v), o = opcao();
    vazia.hidden = n > 0; cheia.hidden = n === 0;
    if (!n) return;
    const foco = doc.activeElement && $('[data-linhas]').contains(doc.activeElement) ? doc.activeElement.closest('[data-q]') : null, onde = foco && [foco.closest('.linha').dataset.i, foco.dataset.q];
    $('[data-linhas]').innerHTML = v.map(L.linha).join('');
    if (onde) { const b = $('.linha[data-i="' + onde[0] + '"] [data-q="' + onde[1] + '"]') || $('[data-q]'); if (b) b.focus(); }
    $('[data-pecas]').textContent = reais(sub);
    $('[data-entrega-nome]').textContent = o ? (o.tipo === 'correios' ? 'Entrega, ' + o.nome : o.nome) : 'Entrega';
    $('[data-entrega]').textContent = o ? (o.preco ? reais(o.preco) : 'grátis') : 'a calcular';
    const desconto = Math.min(X.desconto(), sub), total = sub + (o ? o.preco : 0) - desconto;
    $('[data-linha-desconto]').hidden = !desconto;
    $('[data-desconto]').textContent = desconto ? '- ' + reais(desconto) : '';
    $('[data-total-geral]').textContent = reais(total);
    $('[data-curto]').textContent = n + (n === 1 ? ' item' : ' itens');
    rotulo.textContent = o ? 'Pagar ' + reais(total) + (f.pagamento.value === 'pix' ? ' com Pix' : ' com cartão') : 'Pagar';
    $('[data-zap]').href = L.zap(sacola.mensagem(v) + (o ? '\nEntrega: ' + o.nome + (cotacao && !retirar() ? ', CEP ' + L.mascaraCep(cotacao.lugar.cep) : '') : '') + X.texto());
    const fotos = v.slice(0, 4).map((x) => '<img src="' + L.PRODUTOS[x.slug].foto + '" alt="" width="40" height="40">').join('') + (v.length > 4 ? '<b>+' + (v.length - 4) + '</b>' : '');
    if ($('[data-fotos]').innerHTML !== fotos) $('[data-fotos]').innerHTML = fotos;
    pintarNomes(v); pintarDepois(v, o);
  }

  /** O nome a gravar, grande, com a foto da peça ao lado: é o último lugar para pegar uma letra errada. */
  function pintarNomes(v) {
    const com = v.filter((x) => x.nome);
    $('[data-nomes]').hidden = !com.length;
    $('[data-nomes]').innerHTML = com.length ? '<h2>' + (com.length > 1 ? 'Confira os nomes, letra por letra' : 'Confira o nome, letra por letra') + '</h2><ul>' + com.map((x) => '<li><img src="' + L.PRODUTOS[x.slug].foto + '" alt="" width="56" height="56"><p><span>' + e(L.PRODUTOS[x.slug].nome) + (x.qtd > 1 ? ', ' + x.qtd + ' peças' : '') + '</span><strong>' + e(x.nome) + '</strong></p></li>').join('') + '</ul><p>Gravamos do jeito que está aqui. Se errou, tire a peça da sacola e escolha de novo. <button class="botao-texto" type="button" data-ver-sacola>Abrir a sacola</button></p>' : '';
  }
  $('[data-nomes]').addEventListener('click', (ev) => { if (ev.target.closest('[data-ver-sacola]')) L.abrirGaveta(); });

  /** O que acontece depois de pagar, conforme a entrega escolhida. */
  function pintarDepois(v, o) {
    const pronta = v.every((x) => L.PRODUTOS[x.slug].pronta), dias = L.uteis(pronta ? DADOS.prazo.pronta : DADOS.prazo.encomenda), so = sacola.contar(v) === 1;
    const passos = ['A página do seu pedido mostra que o pagamento caiu. É por ela que você acompanha.', (pronta ? 'Separamos ' : 'Fazemos ') + (so ? 'a peça' : 'as peças') + ' em até ' + dias + '.',
      retirar() ? 'Chamamos no WhatsApp para combinar a retirada.' : !o ? 'Enviamos para o seu endereço.' : o.tipo === 'correios' ? 'Postamos nos Correios, e o código de rastreio aparece na página do pedido.' : 'Combinamos a entrega no WhatsApp.'];
    const html = passos.map((t) => '<li>' + t + '</li>').join('');
    if ($('[data-depois]').innerHTML !== html) $('[data-depois]').innerHTML = html;
  }

  /* ---------- a entrega */
  function pintarModo() {
    const r = retirar();
    $('[data-casa]').hidden = r;
    const t = $('[data-retirada]');
    t.hidden = !r;
    const v = sacola.ler(), pronta = v.every((x) => L.PRODUTOS[x.slug].pronta);
    t.textContent = 'Fica pronto em até ' + L.uteis(pronta ? DADOS.prazo.pronta : DADOS.prazo.encomenda) + '. Quando estiver pronto, chamamos no WhatsApp para combinar o local e o horário.';
    $('[data-cpf]').hidden = !correios();
    endereco.hidden = r || !cotacao;
    pintarResumo();
  }
  function pintarOpcoes() {
    if (!cotacao) { opcoesNaTela.innerHTML = ''; return; }
    if (!cotacao.opcoes.some((o) => o.id === escolha)) escolha = cotacao.opcoes[0].id;
    const l = cotacao.lugar;
    opcoesNaTela.innerHTML = '<p class="fecha__lugar">' + L.ICONE.local + '<span>' + e([l.cidade, l.uf].filter(Boolean).join(', ')) + '</span></p><div class="escolhas" role="radiogroup" aria-label="Forma de entrega">'
      + cotacao.opcoes.map((o) => '<label class="escolha"><input type="radio" name="envio" value="' + e(o.id) + '"' + (o.id === escolha ? ' checked' : '') + '><span class="escolha__caixa"><span><strong>' + e(o.nome) + '</strong><small>Chega até ' + dia(o.ate) + '</small></span><span class="escolha__preco">' + (o.preco ? reais(o.preco) : 'Grátis') + '</span></span></label>').join('')
      + '</div>' + (cotacao.exemplo ? '<p class="campo__dica">Valores de exemplo, só nesta loja em teste.</p>' : '');
    f.cidade.readOnly = !!l.cidade;
    if (l.cidade) f.cidade.value = l.cidade + ', ' + l.uf;
  }
  async function cotar(preencher) {
    const cep = digitos(f.cep.value), minha = ++vez;
    if (cep.length !== 8) return false;
    dica('cep', ''); opcoesNaTela.setAttribute('aria-busy', 'true');
    if (!cotacao || cepCotado !== cep) opcoesNaTela.innerHTML = '<p class="fecha__espera">Calculando a entrega…</p>';
    try {
      const d = await api('frete', { cep, itens: sacola.ler() });
      if (minha !== vez) return false;
      const outro = cepCotado !== cep;
      cotacao = d; cepCotado = cep; L.memoria.por('lilla-cep', cep);
      if (preencher && outro) { f.rua.value = d.lugar.rua || ''; f.bairro.value = d.lugar.bairro || ''; if (!d.lugar.cidade) f.cidade.value = ''; }
      pintarOpcoes(); pintarModo();
      return true;
    } catch (x) {
      if (minha !== vez) return false;
      cotacao = null; cepCotado = ''; pintarOpcoes(); pintarModo();
      if (x.status === 404 || x.status === 422) dica('cep', x.message);
      else opcoesNaTela.innerHTML = '<p class="aviso-erro">' + e(x.message) + ' <button class="botao-texto" type="button" data-recotar>Tentar de novo</button></p>';
      return false;
    } finally { if (minha === vez) opcoesNaTela.removeAttribute('aria-busy'); }
  }

  /* ---------- conferir os campos */
  function dica(nome, texto) {
    const p = form.querySelector('[data-dica="' + nome + '"]'), c = f[nome];
    if (!p) return;
    if (p.dataset.html === undefined) p.dataset.html = p.innerHTML;
    if (texto) p.textContent = texto; else p.innerHTML = p.dataset.html;
    p.classList.toggle('campo__dica--erro', !!texto);
    if (c && c.setAttribute) { c.setAttribute('aria-invalid', texto ? 'true' : 'false'); if (!p.id) p.id = 'dica-' + nome; c.setAttribute('aria-describedby', p.id); }
  }
  const limpo = (n) => f[n].value.replace(/\s+/g, ' ').trim();
  function cpfOk(v) {
    const n = digitos(v);
    if (n.length !== 11 || /^(\d)\1{10}$/.test(n)) return false;
    return [9, 10].every((t) => { let s = 0; for (let i = 0; i < t; i++) s += Number(n[i]) * (t + 1 - i); return s * 10 % 11 % 10 === Number(n[t]); });
  }
  const foneOk = (v) => { let n = digitos(v); if (n.length > 11 && n.startsWith('55')) n = n.slice(2); return /^[1-9][1-9](9\d{8}|[2-5]\d{7})$/.test(n); };
  const REGRAS = {
    cep: () => (retirar() || digitos(f.cep.value).length === 8 ? '' : 'O CEP tem 8 números.'),
    rua: () => (endereco.hidden || limpo('rua') ? '' : 'Falta a rua.'),
    numero: () => (endereco.hidden || limpo('numero') ? '' : 'Falta o número. Se não tem, escreva S/N.'),
    bairro: () => (endereco.hidden || limpo('bairro') ? '' : 'Falta o bairro.'),
    cidade: () => (endereco.hidden || limpo('cidade') ? '' : 'Falta a cidade.'),
    nome: () => (limpo('nome').split(' ').length > 1 ? '' : 'Escreva o nome e o sobrenome.'),
    telefone: () => (foneOk(f.telefone.value) ? '' : 'Confira o número, com o DDD.'),
    email: () => (/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(limpo('email')) ? '' : 'Confira o e-mail.'),
    cpf: () => (!correios() || cpfOk(f.cpf.value) ? '' : 'Confira o CPF. Os Correios pedem na etiqueta.'),
  };
  const conferir = (n) => { const t = REGRAS[n](); dica(n, t); return !t; };
  Object.keys(REGRAS).forEach((n) => {
    f[n].addEventListener('blur', () => { if (f[n].value && n !== 'cep') conferir(n); });
    f[n].addEventListener('input', () => { if (f[n].getAttribute('aria-invalid') === 'true') conferir(n); });
  });

  /* máscaras: só arrumam o que foi digitado, sem brigar com o cursor */
  function mascarar(campo, fazer) {
    campo.addEventListener('input', () => { const fim = campo.selectionStart === campo.value.length, v = fazer(campo.value); if (v !== campo.value && fim) { campo.value = v; campo.setSelectionRange(v.length, v.length); } });
    campo.addEventListener('blur', () => { campo.value = fazer(campo.value); });
  }
  const mascaraFone = (t) => { let n = digitos(t); if (n.length > 11 && n.startsWith('55')) n = n.slice(2); n = n.slice(0, 11); return n.length < 3 ? n : '(' + n.slice(0, 2) + ') ' + (n.length > 10 ? n.slice(2, 7) + '-' + n.slice(7) : n.length > 6 ? n.slice(2, 6) + '-' + n.slice(6) : n.slice(2)); };
  const mascaraCpf = (t) => { const n = digitos(t).slice(0, 11); return [n.slice(0, 3), n.slice(3, 6), n.slice(6, 9)].filter(Boolean).join('.') + (n.length > 9 ? '-' + n.slice(9) : ''); };
  mascarar(f.telefone, mascaraFone);
  mascarar(f.cpf, mascaraCpf);
  L.campoCep(f.cep);

  /* ---------- o que muda na tela */
  f.cep.addEventListener('input', () => { if (digitos(f.cep.value).length === 8 && digitos(f.cep.value) !== cepCotado) cotar(true); });
  form.addEventListener('change', (ev) => {
    if (ev.target.name === 'envio') { escolha = ev.target.value; pintarResumo(); }
    if (ev.target.name === 'modo') { pintarModo(); if (!retirar() && !cotacao && digitos(f.cep.value).length === 8) cotar(true); }
    if (ev.target.name === 'pagamento') pintarResumo();
    rascunhar();
  });
  form.addEventListener('click', (ev) => { if (ev.target.closest('[data-recotar]')) cotar(true); });
  $('[data-linhas]').addEventListener('click', (ev) => {
    const aviso = $('[data-erro-linhas]');
    L.mexerNaLinha(ev, (t) => { aviso.innerHTML = t; aviso.hidden = !t; });
  });
  let espera = 0;
  sacola.mudou(() => { if (enviando) return; pintarModo(); clearTimeout(espera); if (sacola.contar() && !retirar() && cepCotado) espera = setTimeout(() => cotar(false), 500); });

  /* o que foi digitado volta se a página recarregar. O CPF nunca é guardado. */
  const GUARDA = ['nome', 'telefone', 'email', 'numero', 'complemento', 'rua', 'bairro', 'recado'];
  function rascunhar() { const v = { modo: f.modo.value, pagamento: f.pagamento.value }; GUARDA.forEach((n) => { v[n] = f[n].value; }); X.rascunho.forEach((fazer) => fazer(v)); guardar(RASCUNHO, JSON.stringify(v)); }
  form.addEventListener('input', rascunhar);
  try { const v = JSON.parse(lembrar(RASCUNHO) || '{}'); GUARDA.forEach((n) => { if (v[n]) f[n].value = v[n]; }); if (v.modo) f.modo.value = v.modo; if (v.pagamento) f.pagamento.value = v.pagamento; X.lembrado = v; } catch (x) { /* rascunho estragado: começa do zero */ }

  /* o mesmo pedido enviado duas vezes (clique duplo, internet que caiu) não vira dois */
  function marca(texto) { let a = 5381, b = 52711; for (let i = 0; i < texto.length; i++) { const c = texto.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  function semente() { let s = lembrar('lilla-semente'); if (!s) { s = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); guardar('lilla-semente', s); } return s; }

  function falhar(texto, html) { erro.hidden = false; if (html) erro.innerHTML = texto; else erro.textContent = texto; }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (enviando) return;
    erro.hidden = true;
    if (!retirar() && !cotacao && digitos(f.cep.value).length === 8) await cotar(true);
    const ruins = Object.keys(REGRAS).filter((n) => !conferir(n));
    if (ruins.length) { const alvo = f[ruins[0]]; alvo.scrollIntoView({ block: 'center', behavior: 'smooth' }); alvo.focus({ preventScroll: true }); falhar(ruins.length === 1 ? 'Falta acertar um campo.' : 'Falta acertar ' + ruins.length + ' campos.'); return; }
    for (const antes of X.antes) { const texto = await antes(); if (texto) { falhar(texto); return; } }
    if (enviando) return;
    const o = opcao(), v = sacola.ler();
    if (!o) { falhar('Escolha como quer receber.'); f.cep.focus(); return; }
    const corpo = {
      itens: v, pagamento: f.pagamento.value, recado: limpo('recado'), total: sacola.subtotal(v) + o.preco - Math.min(X.desconto(), sacola.subtotal(v)),
      cliente: { nome: limpo('nome'), telefone: digitos(f.telefone.value), email: limpo('email'), ...(correios() ? { cpf: digitos(f.cpf.value) } : {}) },
      entrega: retirar() ? { tipo: 'retirar' } : { tipo: o.tipo, id: o.id, cep: cotacao.lugar.cep, rua: limpo('rua'), numero: limpo('numero'), complemento: limpo('complemento'), bairro: limpo('bairro'), cidade: cotacao.lugar.cidade || limpo('cidade') },
    };
    X.corpo.forEach((fazer) => fazer(corpo));
    corpo.repete = semente() + '-' + marca(JSON.stringify(corpo));
    enviando = true; pagar.disabled = true; const antes = rotulo.textContent; rotulo.textContent = 'Abrindo o pedido…';
    try {
      const d = await api('pedido', corpo);
      let meus = [];
      try { meus = JSON.parse(L.memoria.ler('lilla-pedidos') || '[]'); } catch (x) { meus = []; }
      L.memoria.por('lilla-pedidos', JSON.stringify([{ p: d.numero, c: d.chave, quando: d.pedido.criado }].concat(meus.filter((m) => m.p !== d.numero)).slice(0, 8)));
      guardar('lilla-semente', null);
      sacola.limpar();
      /* recado e presente são deste pedido: o próximo começa sem eles */
      f.recado.value = ''; X.feito.forEach((fazer) => fazer()); rascunhar();
      const link = d.pedido.pagamento.meio === 'cartao' && d.pedido.pagamento.link;
      location.replace(link || '/pedido/?p=' + d.numero + '&c=' + encodeURIComponent(d.chave));
    } catch (x) {
      enviando = false; pagar.disabled = false; rotulo.textContent = antes;
      const d = x.dados || {};
      if (d.campo && X.erros[d.campo]) await X.erros[d.campo](x);
      if (d.campo === 'total') { await cotar(false); falhar(x.message); pagar.focus(); return; }
      if (d.campo === 'cupom') { falhar(x.message); return; }
      if (d.campo && REGRAS[d.campo]) { dica(d.campo, x.message); f[d.campo].scrollIntoView({ block: 'center', behavior: 'smooth' }); f[d.campo].focus({ preventScroll: true }); falhar(x.message); return; }
      falhar(e(x.message) + ' Se preferir, <a href="' + $('[data-zap]').href + '">feche pelo WhatsApp</a>: a mensagem já vai com o pedido.', true);
      pagar.focus({ preventScroll: true });
    }
  });

  /* ---------- a loja em teste preenche sozinha */
  if (L.TESTE) {
    const caixaTeste = $('[data-so-teste]');
    caixaTeste.hidden = false;
    $('[data-exemplo]').addEventListener('click', async () => {
      f.modo.value = 'casa'; f.nome.value = 'Maria de Exemplo'; f.telefone.value = '(65) 99999-1234'; f.email.value = 'maria@exemplo.com.br'; f.cep.value = '78005-370'; f.cpf.value = '529.982.247-25';
      cepCotado = '';
      if (await cotar(true)) { if (!f.rua.value) f.rua.value = 'Rua de Exemplo'; if (!f.bairro.value) f.bairro.value = 'Centro'; f.numero.value = '123'; if (!f.cidade.value) f.cidade.value = 'Cuiabá'; }
      pintarModo(); rascunhar();
    });
  }

  /* no celular o resumo começa fechado: o total aparece na linha de cima */
  const resumo = $('[data-resumo]'), largo = window.matchMedia('(min-width: 1000px)');
  const ajeitar = () => { resumo.open = largo.matches; };
  ajeitar();
  if (largo.addEventListener) largo.addEventListener('change', ajeitar);
  resumo.querySelector('summary').addEventListener('click', (ev) => { if (largo.matches) ev.preventDefault(); });

  pintarModo();
  if (sacola.contar() && !retirar() && digitos(f.cep.value).length === 8) cotar(true);
})();
