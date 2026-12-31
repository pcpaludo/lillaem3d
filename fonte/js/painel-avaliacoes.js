/* Lilla em 3D: a aba Avaliações do painel, e o recado do cartão na ficha do pedido. */
(function () {
  'use strict';
  const P = (window.LillaPainel = window.LillaPainel || { abas: [], acoes: [] });
  const doc = document, L = window.Lilla;
  if (!L) return;
  const { e } = L;
  const GRUPOS = { esperando: 'Para ler', aprovada: 'No site', recusada: 'Recusadas' };
  const VAZIO = { esperando: 'Nenhuma avaliação para ler. Quem comprou avalia pela página do pedido, depois da entrega.', aprovada: 'Nenhuma avaliação no site ainda.', recusada: 'Nenhuma avaliação recusada.' };
  const quando = (iso) => { const d = new Date(new Date(iso) - 144e5).toISOString(); return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); };

  function abrir(el, api) {
    let grupo = 'esperando', dados = null;
    el.innerHTML = '<div class="avalia"><p class="ficha-pedido__nota">Publique também as notas baixas. Esconder avaliação ruim de propósito engana quem compra. Se algo deu errado, responda: a resposta aparece junto.</p><div class="filtros painel__filtros" role="group" aria-label="Mostrar as avaliações" data-grupos></div><p class="aviso-erro" role="alert" hidden></p><div class="painel__lista" data-avaliacoes aria-live="polite"><p class="painel__vazio">Abrindo…</p></div></div>';
    const raiz = el.firstElementChild, filtros = raiz.querySelector('[data-grupos]'), lista = raiz.querySelector('[data-avaliacoes]'), erro = raiz.querySelector('.aviso-erro');
    const falhar = (x) => { erro.textContent = x.status === 401 ? 'Entre de novo no painel.' : x.message; erro.hidden = false; };

    function cartao(a) {
      const baixa = a.nota <= 3, id = e(a.id), no = 'av-' + a.id.replace(/[^a-zA-Z0-9]/g, '-');
      return '<article class="ficha-pedido avalia__uma" data-id="' + id + '"><header><strong>' + L.avaliacao.estrelas(a.nota) + '</strong><span>' + quando(a.criado) + '</span><span class="selo-situacao">' + GRUPOS[a.situacao] + '</span></header>'
        + '<p class="ficha-pedido__quem">' + e(a.nome) + ', pedido ' + e(a.pedido) + '<br>' + e(a.peca) + '</p><p class="avalia__texto">' + (a.texto ? e(a.texto) : 'Deu só a nota.') + '</p>'
        + (a.motivo ? '<p class="ficha-pedido__quem">Motivo da recusa: ' + e(dados.motivos[a.motivo] || a.motivo) + '</p>' : '')
        + '<details class="pedido__mais"' + (baixa && a.situacao === 'esperando' ? ' open' : '') + '><summary>' + (a.resposta ? 'Sua resposta' : 'Responder') + '<span class="sanfona__icone" aria-hidden="true"></span></summary><form class="janela__nota" data-responder><label class="sr" for="' + no + '">Resposta para ' + e(a.nome) + '</label><textarea class="campo__entrada" id="' + no + '" name="resposta" rows="3" maxlength="400">' + e(a.resposta) + '</textarea><button class="botao-texto" type="submit">Guardar resposta</button></form></details>'
        + '<div class="ficha-pedido__botoes">' + (a.situacao !== 'aprovada' ? '<button class="botao botao--primario botao--pequeno" type="button" data-fazer="aprovar">Publicar</button>' : '') + (a.situacao !== 'recusada' ? '<button class="botao botao--contorno botao--pequeno" type="button" data-fazer="perguntar" aria-expanded="false">' + (a.situacao === 'aprovada' ? 'Tirar do site' : 'Recusar') + '</button>' : '') + '</div>'
        + '<div class="avalia__motivo" hidden>' + (baixa ? '<p class="aviso-erro">Esta nota é baixa. Recusar só porque é ruim engana quem compra.</p>' : '') + '<p class="campo__rotulo">Por que não publicar?</p><div class="janela__outros">' + Object.keys(dados.motivos).map((k) => '<button class="botao botao--contorno botao--pequeno" type="button" data-fazer="recusar" data-motivo="' + k + '">' + e(dados.motivos[k]) + '</button>').join('') + '</div></div></article>';
    }
    function pintar() {
      const c = dados.contas, v = dados.avaliacoes.filter((a) => a.situacao === grupo);
      filtros.innerHTML = Object.keys(GRUPOS).map((k) => '<button type="button" class="filtro" data-g="' + k + '" aria-pressed="' + (k === grupo) + '">' + GRUPOS[k] + (c[k] ? ' <b>' + c[k] + '</b>' : '') + '</button>').join('');
      lista.innerHTML = (grupo === 'recusada' && c.baixasEscondidas ? '<p class="aviso-erro">' + (c.baixasEscondidas === 1 ? 'Uma nota de 3 para baixo está escondida.' : c.baixasEscondidas + ' notas de 3 para baixo estão escondidas.') + ' Confira se o motivo é mesmo este.</p>' : '') + (v.length ? v.map(cartao).join('') : '<p class="painel__vazio">' + VAZIO[grupo] + '</p>');
    }
    async function carregar() { try { dados = await api('painel/avaliacoes'); erro.hidden = true; pintar(); } catch (x) { lista.innerHTML = ''; falhar(x); } }
    async function mandar(id, corpo) {
      try { await api('painel/avaliacao', { id, ...corpo }); await carregar(); return true; } catch (x) { falhar(x); return false; }
    }
    filtros.addEventListener('click', (ev) => { const b = ev.target.closest('[data-g]'); if (!b || !dados) return; grupo = b.dataset.g; pintar(); filtros.querySelector('[data-g="' + grupo + '"]').focus(); });
    lista.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-fazer]');
      if (!b) return;
      const ficha = b.closest('[data-id]'), acao = b.dataset.fazer;
      if (acao === 'perguntar') { const m = ficha.querySelector('.avalia__motivo'); m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); if (!m.hidden) m.querySelector('button').focus(); return; }
      const id = ficha.dataset.id, escrita = ficha.querySelector('[name="resposta"]').value, atual = dados.avaliacoes.find((a) => a.id === id);
      ficha.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      /* resposta escrita e não guardada vai junto com a publicação */
      if (acao === 'aprovar' && atual && escrita.trim() !== atual.resposta) try { await api('painel/avaliacao', { id, acao: 'responder', resposta: escrita }); } catch (x) { falhar(x); ficha.querySelectorAll('button').forEach((y) => { y.disabled = false; }); return; }
      if (await mandar(id, { acao, motivo: b.dataset.motivo })) filtros.querySelector('[aria-pressed="true"]').focus(); else ficha.querySelectorAll('button').forEach((x) => { x.disabled = false; });
    });
    lista.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target, b = f.querySelector('button');
      b.disabled = true;
      if (!(await mandar(f.closest('[data-id]').dataset.id, { acao: 'responder', resposta: f.elements.resposta.value }))) b.disabled = false;
    });
    carregar();
  }
  P.abas.push({ id: 'avaliacoes', nome: 'Avaliações', abrir });

  /* na ficha do pedido: o cartão que tem de ir na caixa, com o texto pronto para copiar */
  P.acoes.push((p) => {
    if (!p.presente || !p.presente.sim) return null;
    const c = doc.createElement('div'), m = p.presente.mensagem;
    c.className = 'cartao-presente';
    c.innerHTML = '<strong>É presente</strong><span>' + (m ? 'Escreva no cartão:' : 'Sem recado: vai sem cartão.') + '</span>' + (m ? '<q>' + e(m) + '</q><button class="botao-texto" type="button" data-copiar="' + e(m) + '">Copiar recado</button>' : '') + '<span>Não ponha o preço na caixa.</span>';
    return c;
  });
})();
