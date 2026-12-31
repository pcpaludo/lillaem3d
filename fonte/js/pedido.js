/* Lilla em 3D: a página do pedido. Mostra o Pix, percebe quando ele cai e conta em que pé está a peça. */
(function () {
  'use strict';
  const L = window.Lilla, doc = document;
  if (!L) return;
  const { reais, e, dia, api, ICONE, DADOS } = L;
  const url = new URL(location.href), numero = (url.searchParams.get('p') || '').toUpperCase(), chave = url.searchParams.get('c') || '';
  const endereco = 'p=' + encodeURIComponent(numero) + '&c=' + encodeURIComponent(chave);

  /* ---------- a página que faz o papel do Mercado Pago na loja em teste */
  const teste = doc.querySelector('[data-pagamento-teste]');
  if (teste) {
    const volta = '/pedido/?' + endereco, aviso = teste.querySelector('.aviso-erro');
    teste.querySelector('[data-desistir]').href = volta;
    teste.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-estado]');
      if (!b) return;
      teste.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      try { await api('teste/pagar?' + endereco, { estado: b.dataset.estado }); location.replace(volta); } catch (x) { aviso.textContent = x.message; aviso.hidden = false; teste.querySelectorAll('button').forEach((y) => { y.disabled = false; }); }
    });
    return;
  }

  const caixa = doc.querySelector('[data-acompanhar]');
  if (!caixa) return;
  const aberto = caixa.querySelector('[data-pedido-aberto]'), procura = caixa.querySelector('[data-procura]');
  const meus = () => { try { return JSON.parse(L.memoria.ler('lilla-pedidos') || '[]'); } catch (x) { return []; } };

  /* ---------- sem número: procurar */
  if (!numero || !chave) {
    aberto.hidden = true; procura.hidden = false;
    const lista = caixa.querySelector('[data-meus]'), v = meus();
    if (v.length) {
      lista.hidden = false;
      lista.innerHTML = v.map((m) => '<li><a href="/pedido/?p=' + e(m.p) + '&c=' + encodeURIComponent(m.c) + '"><strong>Pedido ' + e(m.p) + '</strong><span>' + (m.quando ? 'feito ' + dia(new Date(new Date(m.quando) - 144e5).toISOString().slice(0, 10)) : '') + '</span></a></li>').join('');
    }
    const form = caixa.querySelector('[data-achar]'), aviso = form.querySelector('.aviso-erro');
    if (numero) form.elements.numero.value = numero;
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault(); aviso.hidden = true;
      try {
        const d = await api('pedido/achar', { numero: form.elements.numero.value, telefone: form.elements.telefone.value });
        location.href = '/pedido/?p=' + d.numero + '&c=' + encodeURIComponent(d.chave);
      } catch (x) { aviso.textContent = x.message; aviso.hidden = false; }
    });
    return;
  }

  /* ---------- o pedido */
  let atual = null, impresso = '', relogio = 0, desde = Date.now();
  const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Cuiaba' });
  const diaDe = (iso) => new Date(new Date(iso) - 144e5).toISOString().slice(0, 10);
  const quando = (iso) => { const d = diaDe(iso), hoje = diaDe(new Date().toISOString()), amanha = diaDe(new Date(Date.now() + 864e5).toISOString()); return (d === hoje ? 'hoje' : d === amanha ? 'amanhã' : dia(d)) + ', ' + hora(iso); };
  const zap = (p, texto) => L.zap('Olá! É sobre o pedido ' + p.numero + ', do site.' + (texto ? ' ' + texto : ''));
  const botao = (acao, texto, classe) => '<button class="botao ' + (classe || 'botao--primario') + '" type="button" data-acao="' + acao + '">' + texto + '</button>';
  const QR_TESTE = caixa.dataset.qrTeste;

  function blocoPagar(p) {
    const g = p.pagamento, outro = g.meio === 'pix' ? botao('cartao', ICONE.cartao + 'Pagar com cartão', 'botao--contorno') : botao('pix', ICONE.qr + 'Pagar com Pix', 'botao--contorno');
    const so = p.pagamento.simulado ? '<div class="teste__faz"><p><strong>Só no teste.</strong> Faça de conta que o cliente pagou:</p>' + botao('simular', 'O pagamento caiu', 'botao--contorno botao--pequeno') + '</div>' : '';
    if (g.estado === 'incompleto') return cartao('Recebemos menos que o valor do pedido', 'Chame no WhatsApp para completar ou devolver.', '<a class="botao botao--primario" href="' + zap(p, 'O pagamento ficou com valor menor.') + '">' + ICONE.mensagem + 'Resolver no WhatsApp</a>');
    if (g.estado === 'analise') return cartao('Pagamento em análise', 'O Mercado Pago está conferindo o cartão. Assim que aprovar, esta página muda sozinha. Não precisa pagar de novo.', '');
    if (g.estado === 'recusado') return cartao('O cartão não foi aprovado', 'Nada foi cobrado. Tente outro cartão ou pague com Pix.', botao('cartao', ICONE.cartao + 'Tentar outro cartão') + botao('pix', ICONE.qr + 'Pagar com Pix', 'botao--contorno'));
    if (g.estado === 'vencido') return cartao('O código do Pix venceu', 'O pedido continua guardado. Gere outro código ou pague com cartão.', botao('pix', ICONE.qr + 'Gerar outro Pix') + outro);
    if (g.estado === 'erro' || (g.meio === 'pix' && !g.copia)) return cartao('O pagamento não abriu', 'O pedido está guardado e nada foi cobrado. Tente de novo.', botao(g.meio, 'Tentar de novo') + outro);
    if (g.meio === 'cartao') return cartao('Falta pagar', 'O cartão abre na página do Mercado Pago. Depois você volta para cá.', '<a class="botao botao--primario" href="' + e(g.link) + '">' + ICONE.cartao + 'Pagar ' + reais(p.total) + '</a>' + outro) + so;
    return '<div class="pix"><div class="pix__qr">' + (g.qr ? '<img src="data:image/png;base64,' + e(g.qr) + '" alt="QR code do Pix" width="240" height="240">' : '<img src="' + e(QR_TESTE) + '" alt="QR code de teste, que não paga nada" width="240" height="240">') + '</div>'
      + '<div class="pix__lado"><h2>Pague com Pix</h2><p class="pix__valor">' + reais(p.total) + '</p><ol class="pix__passos"><li>Copie o código.</li><li>No app do banco, escolha Pix copia e cola.</li><li>Pronto. Esta página percebe sozinha.</li></ol>'
      + '<p class="pix__codigo" data-codigo>' + e(g.copia) + '</p>' + botao('copiar', ICONE.copiar + '<span>Copiar código do Pix</span>', 'botao--primario botao--largo')
      + '<p class="pix__vale">Vale até ' + quando(g.expira) + '. <button class="botao-texto" type="button" data-acao="cartao">Prefiro pagar com cartão</button></p></div></div>' + so;
  }
  const cartao = (titulo, texto, botoes) => '<div class="situacao"><h2>' + titulo + '</h2><p>' + texto + '</p>' + (botoes ? '<div class="situacao__botoes">' + botoes + '</div>' : '') + '</div>';

  /** O caminho da peça, com o ponto em que ela está. */
  function caminho(p) {
    const t = p.entrega.tipo, ordem = ['pago', 'producao', 'pronto', ...(t === 'retirar' ? [] : ['enviado']), 'entregue'], i = ordem.indexOf(p.situacao);
    const nomes = { pago: ['Pagamento confirmado', 'Recebemos o seu pedido.'], producao: ['Fazendo a sua peça', 'Está na impressora ou no acabamento.'], pronto: ['Pronto', t === 'retirar' ? 'Chamamos no WhatsApp para combinar a retirada.' : t === 'sinop' ? 'Vamos combinar a entrega no WhatsApp.' : 'Falta postar nos Correios.'], enviado: [t === 'sinop' ? 'Saiu para entrega' : 'Postado nos Correios', ''], entregue: [t === 'retirar' ? 'Retirado' : 'Entregue', 'Obrigado por comprar com a gente.'] };
    return '<ol class="caminho">' + ordem.map((s, k) => {
      const h = p.historico.filter((x) => x.situacao === s).pop(), feito = k <= i;
      let mais = k === i ? nomes[s][1] : '';
      if (s === 'enviado' && feito && p.rastreio) mais = 'Código de rastreio: <strong class="rastreio">' + e(p.rastreio) + '</strong> <button class="botao-texto" type="button" data-acao="rastreio">Copiar</button> <a href="https://rastreamento.correios.com.br/app/index.php" target="_blank" rel="noopener">Ver nos Correios</a>';
      return '<li class="' + (k < i ? 'feito' : k === i ? 'agora' : '') + '"' + (k === i ? ' aria-current="step"' : '') + '><strong>' + nomes[s][0] + '</strong>' + (feito && h ? '<small>' + quando(h.quando) + '</small>' : '') + (mais ? '<span>' + mais + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  function linhas(p) {
    return '<ul class="linhas linhas--so">' + p.itens.map((l) => {
      const foto = L.PRODUTOS[l.slug] && L.PRODUTOS[l.slug].foto, esc = [l.opcao && l.opcao.nome, l.gravar && 'Nome: ' + l.gravar, l.liso && 'Sem nome', l.selos && 'Selos: ' + l.selos.map((s) => s.nome).join(', ')].filter(Boolean);
      return '<li class="linha"><span class="linha__foto">' + (foto ? '<img src="' + foto + '" alt="" width="72" height="72">' : '') + '</span><div class="linha__meio"><span class="linha__nome">' + (l.qtd > 1 ? l.qtd + ' x ' : '') + e(l.nome) + '</span>' + esc.map((t) => '<span class="linha__escolha">' + e(t) + '</span>').join('') + '<div class="linha__pe"><span></span><strong class="linha__preco">' + reais(l.total) + '</strong></div></div></li>';
    }).join('') + '</ul>';
  }

  function pintar(p) {
    atual = p;
    const copia = JSON.stringify(p);
    if (copia === impresso) return;
    impresso = copia;
    const s = p.situacao, esperando = s === 'aguardando', en = p.entrega.endereco, oi = p.cliente.nome.charAt(0).toUpperCase() + p.cliente.nome.slice(1);
    const titulo = esperando ? 'Pedido ' + p.numero : s === 'cancelado' ? 'Pedido cancelado' : s === 'devolvido' ? 'Pagamento devolvido' : s === 'pago' ? 'Obrigado, ' + e(oi) + '!' : 'Pedido ' + p.numero;
    const intro = esperando ? 'Guardamos o seu pedido. Falta só o pagamento.' : s === 'cancelado' ? 'Este pedido foi cancelado. Se foi engano, chame no WhatsApp.' : s === 'devolvido' ? 'O valor deste pedido foi devolvido. No cartão, o estorno pode aparecer só na próxima fatura.' : s === 'pago' ? 'Pagamento confirmado. O número do seu pedido é <strong>' + p.numero + '</strong>.' : '';
    const previsto = !esperando && !['cancelado', 'devolvido', 'entregue'].includes(s) ? '<p class="previsao">' + (p.entrega.tipo === 'retirar' ? 'Pronto até ' : 'Chega até ') + '<strong>' + dia(p.entrega.ate) + '</strong></p>' : '';
    aberto.innerHTML = '<h1 class="fecha__titulo">' + titulo + '</h1>' + (intro ? '<p class="intro">' + intro + '</p>' : '') + previsto
      + '<div class="acompanha__grade"><div>' + (esperando ? blocoPagar(p) : ['cancelado', 'devolvido'].includes(s) ? '' : caminho(p))
      + '<p class="acompanha__zap"><a class="botao botao--contorno" href="' + zap(p) + '">' + ICONE.mensagem + 'Falar sobre este pedido</a></p>' + (esperando ? '' : '<p class="acompanha__guarde">Guarde o endereço desta página: é por aqui que você acompanha.</p>') + '</div>'
      + '<aside class="resumo resumo--pedido"><h2>O que você pediu</h2>' + linhas(p) + (p.recado ? '<p class="acompanha__recado">Recado: ' + e(p.recado) + '</p>' : '')
      + '<dl class="contas"><div><dt>Peças</dt><dd>' + reais(p.subtotal) + '</dd></div><div><dt>' + e(p.entrega.tipo === 'correios' ? 'Entrega, ' + p.entrega.nome : p.entrega.nome) + '</dt><dd>' + (p.frete ? reais(p.frete) : 'grátis') + '</dd></div></dl><p class="etiqueta-total"><span>Total</span><strong>' + reais(p.total) + '</strong></p>'
      + (en && en.rua ? '<p class="acompanha__onde">' + ICONE.local + '<span>' + e(en.rua + ', ' + en.numero + (en.complemento ? ', ' + en.complemento : '')) + '<br>' + e(en.bairro + ', ' + en.cidade + ', ' + en.uf) + '<br>CEP ' + L.mascaraCep(en.cep) + '</span></p>' : '') + '</aside></div>';
    doc.title = (esperando ? 'Pagar o pedido ' : 'Pedido ') + p.numero + ' | Lilla em 3D';
    doc.dispatchEvent(new CustomEvent('lilla:pedido', { detail: { pedido: p, endereco, aberto } })); /* os pedido-*.js completam a tela a partir daqui */
  }

  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); return true; } catch (x) {
      const t = doc.createElement('textarea');
      t.value = texto; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;opacity:0';
      doc.body.appendChild(t); t.select();
      let deu = false;
      try { deu = doc.execCommand('copy'); } catch (y) { deu = false; }
      t.remove();
      return deu;
    }
  }

  aberto.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-acao]');
    if (!b || !atual) return;
    const acao = b.dataset.acao;
    if (acao === 'copiar' || acao === 'rastreio') {
      const deu = await copiar(acao === 'copiar' ? atual.pagamento.copia : atual.rastreio), alvo = b.querySelector('span') || b, antes = alvo.textContent;
      alvo.textContent = deu ? 'Copiado' : 'Segure no código para copiar';
      setTimeout(() => { if (alvo.isConnected) alvo.textContent = antes; }, 2600);
      return;
    }
    aberto.querySelectorAll('button').forEach((x) => { x.disabled = true; });
    try {
      const d = acao === 'simular' ? await api('teste/pagar?' + endereco, { estado: 'aprovado' }) : await api('pedido/pagar?' + endereco, { meio: acao });
      if (acao === 'cartao' && d.pedido.pagamento.link) { location.href = d.pedido.pagamento.link; return; }
      desde = Date.now(); impresso = ''; pintar(d.pedido); agendar();
      if (acao === 'simular') window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (x) {
      aberto.querySelectorAll('button').forEach((y) => { y.disabled = false; });
      let a = aberto.querySelector('.aviso-erro');
      if (!a) { a = doc.createElement('p'); a.className = 'aviso-erro'; a.setAttribute('role', 'alert'); b.closest('div').appendChild(a); }
      a.textContent = x.message;
    }
  });

  /* pergunta de tempos em tempos, só com a página à vista: rápido no começo, devagar depois */
  function agendar() {
    clearTimeout(relogio);
    if (!atual || ['entregue', 'cancelado', 'devolvido'].includes(atual.situacao)) return;
    const min = (Date.now() - desde) / 60000;
    relogio = setTimeout(olhar, atual.situacao !== 'aguardando' ? 120000 : min < 5 ? 4000 : min < 20 ? 12000 : 60000);
  }
  async function olhar() {
    clearTimeout(relogio);
    if (doc.hidden) return;
    try {
      const antes = atual && atual.situacao, d = await api('pedido?' + endereco);
      pintar(d.pedido);
      if (antes === 'aguardando' && d.pedido.situacao === 'pago') window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (x) {
      if (!atual) { aberto.innerHTML = '<h1 class="fecha__titulo">Pedido não encontrado</h1><p class="intro">' + e(x.message) + '</p><p class="situacao__botoes"><a class="botao botao--primario" href="/pedido/">Procurar pelo número</a><a class="botao botao--contorno" href="' + L.zap('Olá! Não estou achando o meu pedido' + (numero ? ' ' + numero : '') + ' no site.') + '">' + ICONE.mensagem + 'Chamar no WhatsApp</a></p>'; return; }
    }
    agendar();
  }
  doc.addEventListener('visibilitychange', () => { if (!doc.hidden && atual) olhar(); });
  /* voltou do Mercado Pago pelo botão do navegador: a página guardada pode estar velha */
  window.addEventListener('pageshow', (ev) => { if (ev.persisted) olhar(); });
  /* o endereço fica limpo do que o Mercado Pago pendura nele */
  if (url.searchParams.size > 2 || url.searchParams.has('volta')) history.replaceState(null, '', '/pedido/?' + endereco);
  olhar();
})();
