/* Lilla em 3D: o que a página do pedido mostra a mais: o cartão do presente, o desconto, a avaliação depois da entrega e "Comprar de novo". */
(function () {
  'use strict';
  const L = window.Lilla, doc = document;
  if (!L || !doc.querySelector('[data-acompanhar]')) return;
  const { sacola, reais, e, api, PRODUTOS } = L, A = L.avaliacao;
  const PALAVRA = ['', 'Ruim', 'Fraca', 'Boa', 'Muito boa', 'Ótima'];
  let quadro = null, dequem = '';

  doc.addEventListener('lilla:pedido', (ev) => {
    const { pedido: p, endereco, aberto } = ev.detail;
    extras(p, aberto);
    if (p.situacao !== 'entregue') { if (quadro) quadro.remove(); quadro = null; dequem = ''; return; }
    deNovo(p, aberto);
    avaliar(p, endereco, aberto);
  });

  /* ---------- presente e desconto, no resumo do pedido */
  function extras(p, aberto) {
    const contas = aberto.querySelector('.resumo .contas');
    if (!contas) return;
    if (p.desconto && !contas.querySelector('[data-desconto]')) {
      const codigo = p.cupom && (p.cupom.codigo || (typeof p.cupom === 'string' ? p.cupom : ''));
      contas.insertAdjacentHTML('beforeend', '<div data-desconto><dt>' + (codigo ? 'Cupom ' + e(codigo) : 'Desconto') + '</dt><dd>- ' + reais(p.desconto) + '</dd></div>');
    }
    if (p.presente && p.presente.sim) contas.insertAdjacentHTML('beforebegin', '<div class="cartao-presente"><strong>É presente</strong>' + (p.presente.mensagem ? '<span>No cartão vai escrito:</span><q>' + e(p.presente.mensagem) + '</q>' : '<span>A caixa vai sem o preço e sem cartão.</span>') + '</div>');
  }

  /* ---------- comprar de novo: as mesmas escolhas, com o preço de hoje */
  function deNovo(p, aberto) {
    const lugar = aberto.querySelector('.acompanha__zap');
    if (!lugar) return;
    const b = doc.createElement('button'), aviso = doc.createElement('p');
    b.type = 'button'; b.className = 'botao botao--primario'; b.textContent = 'Comprar de novo';
    aviso.className = 'aviso-erro acompanha__denovo'; aviso.setAttribute('role', 'alert'); aviso.hidden = true;
    lugar.classList.add('situacao__botoes'); lugar.prepend(b); lugar.after(aviso);
    b.addEventListener('click', () => {
      const fora = [], cheia = [], semNome = [];
      let postas = 0;
      p.itens.forEach((l) => {
        const q = PRODUTOS[l.slug];
        if (!q || (q.opcoes && !q.opcoes.some((o) => l.opcao && o.id === l.opcao.id)) || (q.selos && !(l.selos && l.selos.every((s) => q.selos[s.id])))) { fora.push(l.nome); return; }
        if (q.campo && !l.gravar && !l.liso) { semNome.push(l.nome); return; }
        const x = { slug: l.slug, qtd: l.qtd };
        if (l.opcao) x.opcao = l.opcao.id;
        if (l.gravar) x.nome = l.gravar;
        if (l.liso) x.liso = true;
        if (l.selos) x.selos = l.selos.map((s) => s.id);
        if (sacola.por(x)) postas += 1; else cheia.push(l.nome);
      });
      const falta = [fora.length && 'Não está mais à venda aqui: ' + fora.join(', ') + '.', cheia.length && 'Já está no máximo da sacola: ' + cheia.join(', ') + '.', semNome.length && 'Escolha o nome na página da peça: ' + semNome.join(', ') + '.'].filter(Boolean).join(' ');
      aviso.textContent = falta; aviso.hidden = !falta;
      if (postas) L.abrirGaveta('Pusemos na sacola, com o preço de hoje.' + (falta ? ' ' + falta : ''));
    });
  }

  /* ---------- avaliar */
  async function avaliar(p, endereco, aberto) {
    if (quadro && dequem === p.numero) { por(aberto); return; }
    let d;
    try { d = await api('pedido/avaliar?' + endereco); } catch (x) { return; }
    if (!d.pecas.length || quadro) return;
    dequem = p.numero;
    quadro = doc.createElement('section');
    /* dentro de uma área que avisa mudança: aqui dentro quem avisa é só o recado de cada peça */
    quadro.className = 'avaliar'; quadro.setAttribute('aria-labelledby', 'avaliar-titulo'); quadro.setAttribute('aria-live', 'off');
    quadro.innerHTML = '<h2 id="avaliar-titulo">' + (d.pecas.every((x) => x.minha) ? 'A sua avaliação' : d.pecas.length > 1 ? 'Como ficaram as peças?' : 'Como ficou a peça?') + '</h2><p class="avaliar__nota">Lemos antes de publicar. No site aparecem o seu primeiro nome, o mês, a nota e o texto.</p><ul>' + d.pecas.map((x, i) => '<li data-peca="' + i + '"></li>').join('') + '</ul>';
    d.pecas.forEach((x, i) => { const li = quadro.querySelector('[data-peca="' + i + '"]'); if (x.minha) feita(li, x); else pedir(li, x, i, d.letras, endereco); });
    por(aberto);
  }
  function por(aberto) { const g = aberto.querySelector('.acompanha__grade'); if (g && quadro.nextElementSibling !== g) g.before(quadro); }

  const cabeca = (x) => (PRODUTOS[x.slug] ? '<img src="' + PRODUTOS[x.slug].foto + '" alt="" width="64" height="64">' : '<span></span>');
  function feita(li, x, agora) {
    const m = x.minha, diz = m.situacao === 'aprovada' ? 'Está na página da peça.' : m.situacao === 'recusada' ? 'Não publicamos esta avaliação. Fale com a gente pelo WhatsApp se quiser saber o motivo.' : 'Recebemos. Ela entra no site depois que lermos.';
    li.innerHTML = '<div class="avaliar__peca">' + cabeca(x) + '<div><strong>' + e(x.nome) + '</strong><p class="avaliar__minha">' + A.estrelas(m.nota) + ' ' + PALAVRA[m.nota] + '</p>' + (m.texto ? '<p>' + e(m.texto) + '</p>' : '') + (m.resposta ? '<p class="avaliacoes__resposta"><strong>Resposta da Lilla em 3D</strong>' + e(m.resposta) + '</p>' : '') + '<p class="avaliar__nota" tabindex="-1">' + (agora ? 'Obrigado! ' : '') + diz + '</p></div></div>';
    if (agora) li.querySelector('[tabindex]').focus();
  }
  function pedir(li, x, i, letras, endereco) {
    li.innerHTML = '<form class="avaliar__peca" novalidate>' + cabeca(x) + '<div><fieldset class="notas"><legend><strong>' + e(x.nome) + '</strong></legend><div class="notas__fila">'
      + [1, 2, 3, 4, 5].map((n) => '<label><input type="radio" name="nota" value="' + n + '"><span aria-hidden="true">' + A.ESTRELA + '</span><span class="sr">' + n + ' de 5, ' + PALAVRA[n].toLowerCase() + '</span></label>').join('') + '<output aria-hidden="true">Toque para dar a nota</output></div></fieldset>'
      + '<div class="avaliar__texto" hidden><div class="campo"><div class="campo__cima"><label class="campo__rotulo" for="av-' + i + '">Conte como ficou <span class="campo__opcional">(se quiser)</span></label><span class="campo__conta" aria-hidden="true">0 de ' + letras + '</span></div><textarea class="campo__entrada" id="av-' + i + '" name="texto" rows="3" maxlength="' + letras + '" aria-describedby="av-dica-' + i + '"></textarea><p class="campo__dica" id="av-dica-' + i + '">Até ' + letras + ' letras. Não escreva telefone nem endereço: o texto vai para o site.</p></div>'
      + '<button class="botao botao--primario" type="submit">Enviar avaliação</button></div><p class="aviso-erro" role="alert" hidden></p></div></form>';
    const form = li.firstElementChild, fila = form.querySelector('.notas__fila'), palavra = form.querySelector('output'), t = form.elements.texto, conta = form.querySelector('.campo__conta'), aviso = form.querySelector('.aviso-erro'), b = form.querySelector('[type="submit"]');
    form.addEventListener('change', (ev) => { if (ev.target.name !== 'nota') return; const n = Number(ev.target.value); fila.dataset.nota = n; palavra.textContent = PALAVRA[n]; form.querySelector('.avaliar__texto').hidden = false; aviso.hidden = true; });
    t.addEventListener('input', () => { conta.textContent = t.value.length + ' de ' + letras; });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (b.disabled) return;
      const n = Number(form.elements.nota.value);
      if (!n) { aviso.textContent = 'Escolha uma nota de 1 a 5.'; aviso.hidden = false; form.querySelector('[name="nota"]').focus(); return; }
      aviso.hidden = true; b.disabled = true; b.textContent = 'Enviando…';
      try { const d = await api('pedido/avaliar?' + endereco, { slug: x.slug, nota: n, texto: t.value }); feita(li, { ...x, minha: d.minha }, true); } catch (y) { aviso.textContent = y.message; aviso.hidden = false; b.disabled = false; b.textContent = 'Enviar avaliação'; b.focus(); }
    });
  }
})();
