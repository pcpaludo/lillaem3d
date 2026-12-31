/* Lilla em 3D: as abas Peças, Cupons e Resumo do painel. O servidor está em fonte/servidor/extras/estoque.js, cupons.js e resumo.js. */
(function () {
  'use strict';
  const L = window.Lilla, doc = document;
  if (!L || !doc.querySelector('[data-painel]')) return;
  const P = (window.LillaPainel = window.LillaPainel || { abas: [], acoes: [] });
  const { reais, e, PRODUTOS } = L;
  const inteiro = (t) => { const s = String(t).trim(); return s === '' ? null : /^\d{1,6}$/.test(s) ? Number(s) : NaN; };
  /** 'R$ 10,50', '10.5' ou '10' em centavos; vazio vira null e o que não é dinheiro vira NaN. */
  const centavos = (t) => { const s = String(t).trim().replace(/^R\$\s*/i, ''); return s === '' ? null : /^\d{1,6}([.,]\d{1,2})?$/.test(s) ? Math.round(parseFloat(s.replace(',', '.')) * 100) : NaN; };
  const dataBr = (d) => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
  /** Sessão vencida leva de volta para a senha; o resto vira aviso na tela. */
  const falhou = (x, alvo) => { if (x.status === 401) { P.sair(); return; } alvo.textContent = x.message; alvo.hidden = false; alvo.scrollIntoView({ block: 'nearest' }); };

  /* ---------- peças: à venda, pausada e quantas estão prontas */
  function precoDe(p) {
    if (!p.opcoes) return p.preco ? reais(p.preco) : 'Preço pela medida';
    const v = p.opcoes.map((o) => o.preco);
    return reais(Math.min(...v)) + ' a ' + reais(Math.max(...v));
  }
  function situacaoDaPeca(p) {
    if (p.pausada) return 'No site, o botão Comprar virou "Chame no WhatsApp".';
    if (p.estoque === null) return '';
    if (p.estoque < 0) return 'Vendemos mais do que tinha: ' + (p.estoque === -1 ? 'falta 1 peça' : 'faltam ' + -p.estoque + ' peças') + ' para entregar. No site está esgotada.';
    return p.estoque === 0 ? 'Esgotada no site.' : p.estoque <= 5 ? 'No site aparece "' + (p.estoque === 1 ? 'Resta 1' : 'Restam ' + p.estoque) + '".' : '';
  }
  function cartaoPeca(p) {
    const d = PRODUTOS[p.slug] || {}, s = situacaoDaPeca(p), id = 'pp-' + p.slug;
    return '<li class="peca-loja" data-slug="' + p.slug + '"><div class="peca-loja__topo">' + (d.foto ? '<img src="' + d.foto + '" alt="" width="64" height="64" loading="lazy">' : '') + '<div><h3>' + e(p.nome) + '</h3><p>' + (d.url ? precoDe(d) : '') + (p.pronta ? '' : ', feita depois do pedido') + '</p></div></div>'
      + '<fieldset class="chaves"><legend class="sr">' + e(p.nome) + ' no site</legend><label class="chave"><input type="radio" name="' + id + '" value="venda"' + (p.pausada ? '' : ' checked') + '><span>À venda</span></label><label class="chave"><input type="radio" name="' + id + '" value="pausada"' + (p.pausada ? ' checked' : '') + '><span>Pausada</span></label></fieldset>'
      + (p.pronta ? '<form class="peca-loja__estoque" novalidate><label class="campo__rotulo" for="' + id + '-n">Quantas estão prontas</label><div><input class="campo__entrada" id="' + id + '-n" name="n" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Sem controle" value="' + (p.estoque === null ? '' : Math.max(0, p.estoque)) + '" aria-describedby="' + id + '-d"><button class="botao botao--contorno botao--pequeno" type="submit">Guardar</button></div><p class="campo__dica" id="' + id + '-d">Cada peça conta uma, também dentro do kit. O número baixa quando o pedido é pago. Vazio vende sem contar.</p></form>' : '')
      + '<p class="peca-loja__nota" role="status"' + (s ? '' : ' hidden') + '>' + e(s) + '</p><p class="aviso-erro" role="alert" hidden></p></li>';
  }
  P.abas.push({
    id: 'pecas', nome: 'Peças',
    async abrir(el, api) {
      const pintar = (d) => { el.innerHTML = '<h2 class="sr">Peças</h2><p class="painel__nota">Peça pausada continua no site, só que pelo WhatsApp.</p><ul class="pecas-loja">' + d.pecas.map(cartaoPeca).join('') + '</ul>'; };
      pintar(await api('painel/pecas'));
      async function guardar(li, corpo, recado) {
        const erro = li.querySelector('.aviso-erro'), slug = li.dataset.slug;
        erro.hidden = true; li.setAttribute('aria-busy', 'true');
        try {
          const d = await api('painel/peca', { slug, ...corpo }), foco = doc.activeElement && li.contains(doc.activeElement) ? doc.activeElement : null, molde = doc.createElement('ul');
          molde.innerHTML = cartaoPeca(d.pecas.find((p) => p.slug === slug));
          const novo = molde.firstChild, nota = novo.querySelector('.peca-loja__nota');
          li.replaceWith(novo);
          nota.textContent = (recado + ' ' + nota.textContent).trim(); nota.hidden = false;
          const volta = foco && (foco.type === 'radio' ? novo.querySelector('[value="' + foco.value + '"]') : novo.querySelector(foco.name === 'n' ? '[name="n"]' : 'button'));
          if (volta) volta.focus({ preventScroll: true });
        } catch (x) {
          li.removeAttribute('aria-busy');
          if (corpo.pausada !== undefined) li.querySelector('[value="' + (corpo.pausada ? 'venda' : 'pausada') + '"]').checked = true;
          falhou(x, erro);
        }
      }
      el.addEventListener('change', (ev) => { if (ev.target.type === 'radio') { const sim = ev.target.value === 'pausada'; guardar(ev.target.closest('li'), { pausada: sim }, sim ? 'Pausada.' : 'De volta à venda.'); } });
      el.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const li = ev.target.closest('li'), n = inteiro(ev.target.elements.n.value), erro = li.querySelector('.aviso-erro');
        if (Number.isNaN(n)) { erro.textContent = 'Escreva só o número de peças, ou deixe vazio para vender sem contar.'; erro.hidden = false; ev.target.elements.n.focus(); return; }
        guardar(li, { estoque: n }, n === null ? 'Guardado: vende sem contar.' : 'Guardado: ' + n + (n === 1 ? ' pronta.' : ' prontas.'));
      });
    },
  });

  /* ---------- cupons */
  const ESTADO = { valendo: 'Valendo', pausado: 'Pausado', vencido: 'Vencido', esgotado: 'Esgotado' };
  function cartaoCupom(c) {
    const regras = [c.minimo ? 'A partir de ' + reais(c.minimo) + ' em peças' : '', c.ate ? 'Vale até ' + dataBr(c.ate) : 'Sem data para acabar', c.primeira ? 'Só na primeira compra' : '', c.limite ? c.usos + ' de ' + c.limite + ' usos' : c.usos + (c.usos === 1 ? ' uso' : ' usos')].filter(Boolean);
    return '<li class="cupom" data-codigo="' + c.codigo + '"><header><h3>' + c.codigo + '</h3><span class="selo-situacao selo-cupom--' + c.estado + '">' + ESTADO[c.estado] + '</span></header><p class="cupom__quanto">' + e(c.texto) + '</p><ul>' + regras.map((r) => '<li>' + r + '</li>').join('') + '</ul>'
      + '<p class="cupom__botoes"><button class="botao-texto" type="button" data-copia>Copiar código</button><button class="botao-texto" type="button" data-acao="' + (c.pausado ? 'voltar' : 'pausar') + '">' + (c.pausado ? 'Voltar a valer' : 'Pausar') + '</button><button class="botao-texto" type="button" data-acao="apagar">Apagar</button></p></li>';
  }
  const campo = (id, rotulo, resto) => '<div class="campo"><label class="campo__rotulo" for="nc-' + id + '">' + rotulo + '</label><input class="campo__entrada" id="nc-' + id + '" name="' + id + '" autocomplete="off" ' + resto + '></div>';
  P.abas.push({
    id: 'cupons', nome: 'Cupons',
    async abrir(el, api) {
      let dados = await api('painel/cupons');
      el.innerHTML = '<h2 class="sr">Cupons</h2><p class="painel__nota">O desconto sai das peças, nunca da entrega. O uso conta quando o pedido é pago.</p>'
        + '<details class="novo-cupom"><summary>Criar cupom<span class="sanfona__icone" aria-hidden="true"></span></summary><form novalidate>'
        + campo('codigo', 'Código', 'type="text" maxlength="20" autocapitalize="characters" spellcheck="false" aria-describedby="nc-dica"') + '<p class="campo__dica" id="nc-dica">De 3 a 20 letras e números, sem acento.</p>'
        + '<div class="novo-cupom__dois"><div class="campo"><label class="campo__rotulo" for="nc-tipo">Desconto em</label><select class="campo__entrada" id="nc-tipo" name="tipo"><option value="por">%</option><option value="reais">Reais</option></select></div>' + campo('valor', 'Quanto', 'type="text" inputmode="decimal" maxlength="9"') + '</div>'
        + '<p class="novo-cupom__opcional">Daqui para baixo, preencha só o que quiser limitar.</p>'
        + campo('minimo', 'Valor mínimo em peças, em reais', 'type="text" inputmode="decimal" maxlength="9" placeholder="Sem mínimo"')
        + '<div class="novo-cupom__dois novo-cupom__dois--datas">' + campo('ate', 'Vale até o dia', 'type="date"') + campo('limite', 'Limite de usos', 'type="text" inputmode="numeric" maxlength="6" placeholder="Sem limite"') + '</div>'
        + '<label class="marca-caixa"><input type="checkbox" name="primeira"><span>Só na primeira compra de cada WhatsApp</span></label><p class="aviso-erro" role="alert" hidden></p><button class="botao botao--primario" type="submit">Criar cupom</button></form></details>'
        + '<p class="aviso-erro" role="alert" data-erro-cupom hidden></p><p class="sr" role="status" data-dito></p><ul class="cupons"></ul>';
      const lista = el.querySelector('.cupons'), form = el.querySelector('form'), caixa = el.querySelector('details'), erro = form.querySelector('.aviso-erro'), erroLista = el.querySelector('[data-erro-cupom]'), dito = el.querySelector('[data-dito]');
      const pintar = () => { lista.innerHTML = dados.cupons.length ? dados.cupons.map(cartaoCupom).join('') : '<li class="painel__vazio">Nenhum cupom ainda.</li>'; };
      pintar();
      caixa.open = !dados.cupons.length;
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const c = form.elements, reaisOuPor = c.tipo.value, minimo = centavos(c.minimo.value), limite = inteiro(c.limite.value), b = form.querySelector('[type="submit"]');
        const errar = (t, onde) => { erro.textContent = t; erro.hidden = false; if (c[onde]) c[onde].focus(); };
        erro.hidden = true;
        if (Number.isNaN(minimo)) { errar('Escreva o valor mínimo em reais, como 50 ou 49,90.', 'minimo'); return; }
        if (Number.isNaN(limite)) { errar('O limite de usos é um número inteiro.', 'limite'); return; }
        b.disabled = true;
        try {
          dados = await api('painel/cupom', { acao: 'criar', codigo: c.codigo.value, tipo: reaisOuPor, valor: reaisOuPor === 'reais' ? centavos(c.valor.value) : inteiro(c.valor.value), minimo: minimo || 0, ate: c.ate.value, limite: limite || 0, primeira: c.primeira.checked });
          dito.textContent = 'Cupom criado.'; form.reset(); caixa.open = false; pintar(); caixa.querySelector('summary').focus();
        } catch (x) { if (x.status === 401) { P.sair(); return; } errar(x.message, x.dados && x.dados.campo); } finally { b.disabled = false; }
      });
      lista.addEventListener('click', async (ev) => {
        const b = ev.target.closest('button'), li = b && b.closest('.cupom');
        if (!li) return;
        const codigo = li.dataset.codigo, acao = b.dataset.acao;
        erroLista.hidden = true;
        if (b.hasAttribute('data-copia')) { try { await navigator.clipboard.writeText(codigo); b.textContent = 'Copiado'; } catch (x) { b.textContent = 'O navegador não deixou copiar'; } setTimeout(() => { b.textContent = 'Copiar código'; }, 2000); return; }
        if (acao === 'apagar' && !(await P.perguntar('Apagar o cupom ' + codigo + '?', 'Ninguém mais consegue usar. Os pedidos que já têm o desconto continuam como estão.', 'Apagar o cupom'))) return;
        try { dados = await api('painel/cupom', { acao, codigo }); dito.textContent = { pausar: 'Cupom pausado.', voltar: 'Cupom valendo.', apagar: 'Cupom apagado.' }[acao]; pintar(); const volta = lista.querySelector('[data-codigo="' + codigo + '"] [data-acao]'); (volta || caixa.querySelector('summary')).focus(); } catch (x) { falhou(x, erroLista); }
      });
    },
  });

  /* ---------- resumo */
  P.abas.push({
    id: 'resumo', nome: 'Resumo',
    async abrir(el, api) {
      const d = await api('painel/resumo'), linha = (n, v) => '<div><dt>' + n + '</dt><dd>' + v + '</dd></div>';
      el.innerHTML = '<h2 class="resumo__titulo">Últimos ' + d.dias + ' dias</h2>'
        + (d.vendas ? '<dl class="resumo">' + linha(d.vendas === 1 ? 'Venda paga' : 'Vendas pagas', d.vendas) + linha('Peças', reais(d.subtotal)) + linha('Desconto', reais(d.desconto)) + linha('Entrega', reais(d.frete)) + linha('Total recebido', reais(d.total)) + '</dl>'
          + '<h2 class="resumo__titulo">O que mais saiu</h2><ol class="mais-saiu">' + d.pecas.map((p) => { const f = PRODUTOS[p.slug] && PRODUTOS[p.slug].foto; return '<li>' + (f ? '<img src="' + f + '" alt="" width="48" height="48" loading="lazy">' : '<i></i>') + '<span>' + e(p.nome) + '</span><strong>' + p.pecas + (p.pecas === 1 ? ' peça' : ' peças') + '</strong><span class="mais-saiu__valor">' + reais(p.valor) + '</span></li>'; }).join('') + '</ol>'
          : '<p class="painel__vazio">Nenhuma venda paga nos últimos ' + d.dias + ' dias. Pedido pago aparece aqui.</p>')
        + '<div class="resumo__planilha"><button class="botao botao--contorno" type="button" data-baixar>Baixar os pedidos em planilha</button><p class="campo__dica">Todos os pedidos, sem o CPF. Abre no Excel e no Google Planilhas.</p><p class="aviso-erro" role="alert" hidden></p></div>';
      const b = el.querySelector('[data-baixar]'), erro = el.querySelector('.resumo__planilha .aviso-erro');
      b.addEventListener('click', async () => {
        erro.hidden = true; b.disabled = true;
        try {
          const x = await api('painel/planilha');
          if (!x.pedidos) throw new Error('Ainda não tem pedido para baixar.');
          const url = URL.createObjectURL(new Blob([x.texto], { type: 'text/csv;charset=utf-8' })), a = doc.createElement('a');
          a.href = url; a.download = x.nome; doc.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
        } catch (x) { falhou(x, erro); } finally { b.disabled = false; }
      });
    },
  });
})();
