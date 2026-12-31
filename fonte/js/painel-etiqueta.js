/* Painel: preparar a etiqueta na SuperFrete e copiar o endereço, dentro da ficha do pedido que vai pelos Correios. */
(function () {
  'use strict';
  const P = (window.LillaPainel = window.LillaPainel || { abas: [], acoes: [] });
  const novo = (nome, classe, texto) => { const x = document.createElement(nome); if (classe) x.className = classe; if (texto) x.textContent = texto; return x; };
  const cep = (c) => String(c || '').replace(/^(\d{5})(\d{3})$/, '$1-$2');

  /** O endereço em linhas, do jeito que se escreve na caixa. */
  function endereco(p) {
    const e = p.entrega.endereco;
    return [p.cliente.nome, e.rua + ', ' + e.numero + (e.complemento ? ', ' + e.complemento : ''), e.bairro, e.cidade + ', ' + e.uf, 'CEP ' + cep(e.cep)].join('\n');
  }

  P.acoes.push((p, ctx) => {
    if (!p || !p.entrega || p.entrega.tipo !== 'correios' || !p.entrega.endereco || !p.entrega.endereco.rua || !['pago', 'producao', 'pronto', 'enviado'].includes(p.situacao)) return null;
    const caixa = novo('section', 'etiqueta'), titulo = novo('h3', 'etiqueta__titulo', 'Etiqueta dos Correios'), texto = novo('p', 'etiqueta__texto', 'Vendo se já existe etiqueta…');
    const lista = novo('ul', 'etiqueta__faltas'), botoes = novo('div', 'janela__botoes'), preparar = novo('button', 'botao botao--contorno', 'Preparar etiqueta na SuperFrete'), copiar = novo('button', 'botao botao--contorno', 'Copiar endereço'), abrir = novo('a', 'botao botao--contorno', 'Abrir a SuperFrete');
    titulo.id = 'etiqueta-' + p.numero; caixa.setAttribute('aria-labelledby', titulo.id);
    texto.setAttribute('role', 'status'); lista.hidden = true; preparar.type = copiar.type = 'button'; preparar.hidden = abrir.hidden = true;
    abrir.target = '_blank'; abrir.rel = 'noopener';
    botoes.append(preparar, abrir, copiar); caixa.append(titulo, texto, lista, botoes);
    let denovo = false;

    function pintar(d) {
      const duvida = d.estado === 'duvida';
      denovo = duvida; caixa.classList.toggle('etiqueta--atencao', duvida); lista.hidden = true;
      abrir.href = d.abrir; abrir.hidden = d.estado !== 'pronta' && !duvida;
      preparar.hidden = !d.pode || d.estado === 'pronta' || d.estado === 'criando';
      preparar.disabled = d.faltas.length > 0;
      preparar.textContent = duvida ? 'Não achei lá, preparar de novo' : 'Preparar etiqueta na SuperFrete';
      if (d.estado === 'pronta') texto.textContent = 'Envio ' + d.id + ' criado na SuperFrete. Confira os dados e pague lá para imprimir a etiqueta.';
      else if (duvida) texto.textContent = d.aviso;
      else if (d.estado === 'criando') texto.textContent = 'A etiqueta está sendo preparada. Abra o pedido de novo em um minuto.';
      else if (!d.pode) texto.textContent = 'Este pedido não teve etiqueta preparada por aqui.';
      else if (d.faltas.length) {
        texto.textContent = 'Para preparar a etiqueta por aqui, falta preencher no Cloudflare:';
        lista.replaceChildren(...d.faltas.map((f) => novo('li', '', f))); lista.hidden = false;
      } else texto.textContent = 'Cria o envio no carrinho da SuperFrete com os dados deste pedido. Nada é pago por aqui.';
    }
    const falhou = (x) => { texto.textContent = x.message; caixa.classList.add('etiqueta--atencao'); };
    const ler = () => ctx.api('painel/etiqueta?p=' + encodeURIComponent(p.numero)).then((d) => d.etiqueta);

    preparar.addEventListener('click', async () => {
      preparar.disabled = true; caixa.classList.remove('etiqueta--atencao'); texto.textContent = 'Preparando na SuperFrete…';
      try { pintar((await ctx.api('painel/etiqueta', { numero: p.numero, denovo })).etiqueta); if (!abrir.hidden) abrir.focus(); } catch (x) {
        /* mostra o motivo e deixa o botão conforme o que ficou guardado no servidor */
        try { pintar(await ler()); } catch (y) { preparar.disabled = false; }
        falhou(x);
      }
    });
    copiar.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(endereco(p)); copiar.textContent = 'Endereço copiado'; } catch (x) { copiar.textContent = 'O navegador não deixou copiar'; }
      setTimeout(() => { copiar.textContent = 'Copiar endereço'; }, 2500);
    });
    ler().then(pintar, falhou);
    return caixa;
  });
})();
