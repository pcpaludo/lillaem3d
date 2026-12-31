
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
P.acoes.push((p) => {
if (!p.presente || !p.presente.sim) return null;
const c = doc.createElement('div'), m = p.presente.mensagem;
c.className = 'cartao-presente';
c.innerHTML = '<strong>É presente</strong><span>' + (m ? 'Escreva no cartão:' : 'Sem recado: vai sem cartão.') + '</span>' + (m ? '<q>' + e(m) + '</q><button class="botao-texto" type="button" data-copiar="' + e(m) + '">Copiar recado</button>' : '') + '<span>Não ponha o preço na caixa.</span>';
return c;
});
})();
(function () {
'use strict';
const P = (window.LillaPainel = window.LillaPainel || { abas: [], acoes: [] });
const novo = (nome, classe, texto) => { const x = document.createElement(nome); if (classe) x.className = classe; if (texto) x.textContent = texto; return x; };
const cep = (c) => String(c || '').replace(/^(\d{5})(\d{3})$/, '$1-$2');
function endereco(p) {
const e = p.entrega.endereco;
return [p.cliente.nome, e.rua + ', ' + e.numero + (e.complemento ? ', ' + e.complemento : ''), e.bairro, e.cidade + ', ' + e.uf, 'CEP ' + cep(e.cep)].join('\n');
}
P.acoes.push((p, ctx) => {
if (!p || !p.entrega || p.entrega.tipo !== 'correios' || !p.entrega.endereco || !p.entrega.endereco.rua || !['pago', 'producao', 'pronto', 'enviado'].includes(p.situacao)) return null;
const caixa = novo('section', 'postagem'), titulo = novo('h3', 'postagem__titulo', 'Etiqueta dos Correios'), texto = novo('p', 'postagem__texto', 'Vendo se já existe etiqueta…');
const lista = novo('ul', 'postagem__faltas'), botoes = novo('div', 'janela__botoes'), preparar = novo('button', 'botao botao--contorno', 'Preparar etiqueta na SuperFrete'), copiar = novo('button', 'botao botao--contorno', 'Copiar endereço'), abrir = novo('a', 'botao botao--contorno', 'Abrir a SuperFrete');
titulo.id = 'etiqueta-' + p.numero; caixa.setAttribute('aria-labelledby', titulo.id);
texto.setAttribute('role', 'status'); lista.hidden = true; preparar.type = copiar.type = 'button'; preparar.hidden = abrir.hidden = true;
abrir.target = '_blank'; abrir.rel = 'noopener';
botoes.append(preparar, abrir, copiar); caixa.append(titulo, texto, lista, botoes);
let denovo = false;
function pintar(d) {
const duvida = d.estado === 'duvida';
denovo = duvida; caixa.classList.toggle('postagem--atencao', duvida); lista.hidden = true;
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
const falhou = (x) => { texto.textContent = x.message; caixa.classList.add('postagem--atencao'); };
const ler = () => ctx.api('painel/etiqueta?p=' + encodeURIComponent(p.numero)).then((d) => d.etiqueta);
preparar.addEventListener('click', async () => {
preparar.disabled = true; caixa.classList.remove('postagem--atencao'); texto.textContent = 'Preparando na SuperFrete…';
try { pintar((await ctx.api('painel/etiqueta', { numero: p.numero, denovo })).etiqueta); if (!abrir.hidden) abrir.focus(); } catch (x) {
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
(function () {
'use strict';
const L = window.Lilla, doc = document;
if (!L || !doc.querySelector('[data-painel]')) return;
const P = (window.LillaPainel = window.LillaPainel || { abas: [], acoes: [] });
const { reais, e, PRODUTOS } = L;
const inteiro = (t) => { const s = String(t).trim(); return s === '' ? null : /^\d{1,6}$/.test(s) ? Number(s) : NaN; };
const centavos = (t) => { const s = String(t).trim().replace(/^R\$\s*/i, ''); return s === '' ? null : /^\d{1,6}([.,]\d{1,2})?$/.test(s) ? Math.round(parseFloat(s.replace(',', '.')) * 100) : NaN; };
const dataBr = (d) => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const falhou = (x, alvo) => { if (x.status === 401) { P.sair(); return; } alvo.textContent = x.message; alvo.hidden = false; alvo.scrollIntoView({ block: 'nearest' }); };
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
(function () {
'use strict';
const L = window.Lilla;
if (!L) return;
const P = (window.LillaPainel = window.LillaPainel || { abas: [], acoes: [] });
const ETAPA = { visita: 'Entraram no site', peca: 'Abriram uma peça', sacola: 'Puseram na sacola', fechar: 'Foram fechar o pedido', pedido: 'Fizeram o pedido', pago: 'Pagaram' };
const VEIO = { direto: 'Direto ou link', google: 'Google', instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', tiktok: 'TikTok', outros: 'Outros sites' };
const { e } = L, dia = (d) => d.slice(8) + '/' + d.slice(5, 7);
let dias = 30;
const barras = (lista, nome, titulo) => {
const maior = Math.max(1, ...lista.map((x) => x.n));
return '<ol class="medida" aria-label="' + titulo + '">' + lista.map((x) => '<li><span class="medida__nome">' + e(nome(x)) + '</span><b>' + x.n.toLocaleString('pt-BR') + '</b><meter min="0" max="' + maior + '" value="' + x.n + '" aria-hidden="true"></meter></li>').join('') + '</ol>';
};
async function desenhar(el, api) {
el.innerHTML = '<p class="acompanha__espera">Abrindo…</p>';
let d;
try { d = await api('painel/visitas?dias=' + dias); } catch (erro) { el.innerHTML = '<p class="aviso-erro" role="alert">' + e(erro.message) + '</p>'; return; }
const total = d.etapas[0].n, maior = Math.max(1, ...d.porDia.map((x) => x.n)), melhor = d.porDia.reduce((a, b) => (b.n > a.n ? b : a));
const escolher = '<div class="filtros painel__filtros" role="group" aria-label="Período">' + [7, 30, 90].map((n) => '<button type="button" class="filtro" data-dias="' + n + '" aria-pressed="' + (n === dias) + '">' + n + ' dias</button>').join('') + '</div>';
el.innerHTML = escolher + (total ? '<h2 class="medida__titulo">Do site até a compra</h2>' + barras(d.etapas, (x) => ETAPA[x.id], 'Do site até a compra') +
'<p class="medida__nota">De cada 100 pessoas que entraram, ' + Math.round((d.etapas[5].n / total) * 100) + ' pagaram.</p>' +
'<h2 class="medida__titulo">Visitas por dia</h2><svg class="medida__dias" viewBox="0 0 ' + d.porDia.length * 10 + ' 64" preserveAspectRatio="none" role="img" aria-label="Visitas por dia. O melhor dia foi ' + dia(melhor.dia) + ', com ' + melhor.n + '.">' +
d.porDia.map((x, i) => { const h = x.n ? Math.max(3, (x.n / maior) * 60) : 1; return '<rect x="' + (i * 10 + 1) + '" y="' + (64 - h) + '" width="8" height="' + h + '"><title>' + dia(x.dia) + ': ' + x.n + '</title></rect>'; }).join('') + '</svg>' +
'<p class="medida__nota">Melhor dia: ' + dia(melhor.dia) + ', com ' + melhor.n + (melhor.n === 1 ? ' visita.' : ' visitas.') + '</p>' +
'<h2 class="medida__titulo">De onde vieram</h2>' + barras(d.veio, (x) => VEIO[x.id] || 'Outros sites', 'De onde vieram') +
(d.pecas.length ? '<h2 class="medida__titulo">Peças mais abertas</h2>' + barras(d.pecas, (x) => x.nome, 'Peças mais abertas') : '')
: '<p class="medida__nota">Nenhuma visita contada nesse período. A contagem começa quando a primeira pessoa entrar.</p>');
el.querySelectorAll('[data-dias]').forEach((b) => b.addEventListener('click', () => { dias = Number(b.dataset.dias); desenhar(el, api); }));
}
P.abas.push({ id: 'visitas', nome: 'Visitas', abrir: desenhar });
})();
(function () {
'use strict';
const L = window.Lilla, doc = document, caixa = doc.querySelector('[data-painel]');
if (!L || !caixa) return;
const { reais, e, dia, api, ICONE, PRODUTOS } = L;
const $ = (s) => caixa.querySelector(s), janela = doc.querySelector('[data-janela]'), entrar = $('[data-entrar]'), dentro = $('[data-dentro]'), lista = $('[data-lista]'), erro = $('[data-erro]'), filtros = $('[data-filtros-painel]'), busca = doc.getElementById('p-busca');
const P = (window.LillaPainel = window.LillaPainel || { abas: [], acoes: [] }), ORDEM = ['pecas', 'cupons', 'resumo'];
const NOMES = { fazer: 'Fazer', fazendo: 'Fazendo', prontos: 'Prontos', enviados: 'Enviados', esperando: 'Esperando pagar', fechados: 'Fechados', todos: 'Todos' };
const SITUACAO = { aguardando: 'Esperando pagar', pago: 'Pago, falta fazer', producao: 'Fazendo', pronto: 'Pronto', enviado: 'Enviado', entregue: 'Entregue', cancelado: 'Cancelado', devolvido: 'Devolvido' };
const VAZIO = { fazer: 'Nada para fazer agora. Pedido pago aparece aqui.', fazendo: 'Nenhuma peça em produção.', prontos: 'Nenhuma peça esperando sair.', enviados: 'Nenhum pedido a caminho.', esperando: 'Ninguém com pagamento pendente.', fechados: 'Nenhum pedido fechado ainda.', todos: 'Nenhum pedido ainda.' };
let filtro = 'fazer', dados = null, relogio = 0, vez = 0, ficha = null; /* ficha: o pedido aberto na janela, que pode já ter saído da lista */
const local = (iso) => new Date(new Date(iso) - 144e5).toISOString().slice(0, 10);
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Cuiaba' });
const quando = (iso) => { const d = local(iso), h = local(new Date().toISOString()); return (d === h ? 'hoje' : d.slice(8) + '/' + d.slice(5, 7)) + ', ' + hora(iso); };
const fone = (t) => (t ? '(' + t.slice(0, 2) + ') ' + t.slice(2, -4) + '-' + t.slice(-4) : '');
const para = (p, texto) => 'https://wa.me/55' + p.cliente.telefone + (texto ? '?text=' + encodeURIComponent(texto) : '');
const primeiro = (p) => p.cliente.nome.split(' ')[0];
const site = location.origin;
function passo(p) {
const t = p.entrega.tipo;
return { pago: ['producao', 'Comecei a fazer'], producao: ['pronto', 'Ficou pronto'], pronto: t === 'retirar' ? ['entregue', 'Foi retirado'] : t === 'sinop' ? ['enviado', 'Saiu para entrega'] : ['enviado', 'Postei nos Correios'], enviado: ['entregue', 'Chegou'] }[p.situacao];
}
function recado(p) {
const oi = 'Oi, ' + primeiro(p) + '! ', link = ' Acompanhe por aqui: ' + site + p.acompanhar;
return { aguardando: oi + 'Vi que o seu pedido ' + p.numero + ' ainda está esperando o pagamento. Precisa de ajuda?' + link, pago: oi + 'Recebemos o pagamento do pedido ' + p.numero + '.' + link, producao: oi + 'Começamos a fazer o seu pedido ' + p.numero + '.' + link,
pronto: oi + (p.entrega.tipo === 'correios' ? 'O seu pedido ' + p.numero + ' ficou pronto e já vai para os Correios.' : 'O seu pedido ' + p.numero + ' ficou pronto. Qual horário fica bom para você?'),
enviado: oi + (p.entrega.tipo === 'sinop' ? 'O seu pedido ' + p.numero + ' saiu para entrega.' : 'O seu pedido ' + p.numero + ' foi postado.' + (p.rastreio ? ' Código de rastreio: ' + p.rastreio + '.' : '') + link), entregue: oi + 'O seu pedido ' + p.numero + ' chegou bem? Se puder, avalie a gente: ' + site + '/avaliar' }[p.situacao] || oi;
}
const avisos = (p) => (p.sobra && p.sobra.length ? '<p class="aviso-erro">Pagaram duas vezes. Devolva ' + p.sobra.map((s) => reais(s.valor)).join(' e ') + ' no Mercado Pago.</p>' : '') + (p.pagamento.estado === 'incompleto' ? '<p class="aviso-erro">Pagaram ' + reais(p.pagamento.valor || 0) + ' de ' + reais(p.total) + '.</p>' : '');
function itens(p) {
return '<ul class="ficha-itens">' + p.itens.map((l) => {
const foto = L.foto(l), forma = l.link ? '<span class="ficha-itens__forma"><a href="' + e(l.link) + '" target="_blank" rel="noopener">Abrir a forma em 3D</a><button class="botao-texto" type="button" data-copiar="' + e(l.link) + '">Copiar link</button></span>' : '';
return '<li>' + (foto ? '<img src="' + foto + '" alt="" width="56" height="56" loading="lazy">' : '') + '<div><span>' + l.qtd + ' x ' + e(l.nome) + (l.opcao ? ', ' + e(l.opcao.nome) : '') + '</span>' + (l.gravar ? '<strong class="gravar">' + e(l.gravar) + '</strong><button class="botao-texto" type="button" data-copiar="' + e(l.gravar) + '">Copiar nome</button>' : '') + (l.liso ? '<strong>Sem nome</strong>' : '') + (l.selos ? '<strong>Selos: ' + l.selos.map((s) => e(s.nome)).join(', ') + '</strong>' : '') + forma + '</div></li>';
}).join('') + '</ul>';
}
const cupomDe = (p) => (p.cupom ? p.cupom.codigo || p.cupom : '');
const presente = (p) => (p.presente && p.presente.sim ? linhaDado('Presente', '<span data-presente>Caixa sem preço</span>' + (p.presente.mensagem ? ', com o cartão deste recado:<span class="recado-presente">' + e(p.presente.mensagem) + '</span><button class="botao-texto" type="button" data-copiar="' + e(p.presente.mensagem) + '">Copiar recado</button>' : ', sem cartão')) : '');
const entrega = (p) => (p.entrega.tipo === 'correios' ? p.entrega.nome + ', ' + p.entrega.endereco.cidade + ', ' + p.entrega.endereco.uf : p.entrega.nome);
function cartao(p) {
const s = passo(p);
return '<article class="ficha-pedido" data-numero="' + p.numero + '"><header><strong>' + p.numero + '</strong><span>' + quando(p.criado) + '</span><span class="selo-situacao selo-situacao--' + p.situacao + '">' + SITUACAO[p.situacao] + '</span></header>' + avisos(p) + itens(p)
+ '<p class="ficha-pedido__quem">' + e(p.cliente.nome) + '<br>' + e(entrega(p)) + '</p><p class="ficha-pedido__conta">' + (p.sai && ['pago', 'producao', 'pronto'].includes(p.situacao) ? '<span' + (p.atrasado ? ' class="atrasado"' : '') + '>' + (p.atrasado ? 'Atrasado: era até ' : 'Sai até ') + dia(p.sai) + '</span>' : '<span></span>') + '<strong>' + reais(p.total) + '</strong></p>'
+ (p.presente && p.presente.sim ? '<p class="ficha-pedido__nota">É presente: caixa sem preço' + (p.presente.mensagem ? ' e com o cartão do recado' : '') + '</p>' : '') + (p.nota ? '<p class="ficha-pedido__nota">' + e(p.nota) + '</p>' : '') + '<div class="ficha-pedido__botoes">' + (s ? '<button class="botao botao--primario botao--pequeno" type="button" data-ir="' + s[0] + '">' + s[1] + '</button>' : '') + '<button class="botao botao--contorno botao--pequeno" type="button" data-ver>Ver tudo</button></div></article>';
}
const FALTAS = {
banco: ['Banco de pedidos', 'Criar no Cloudflare (grátis). Sem ele, os pedidos de teste somem em até 3 dias.'], mercadopago: ['Chave do Mercado Pago', 'Sem ela, o pagamento é de mentira.'], superfrete: ['Chave da SuperFrete', 'Sem ela, o frete é valor de exemplo.'],
senha: ['Senha deste painel', 'Sem ela, quem tem o link de teste entra.'], vendedor: ['Nome, CPF ou CNPJ e endereço de quem vende', 'A lei pede isso à vista em loja na internet.'],
};
function pintar() {
const c = dados.contas;
$('[data-mes]').textContent = dados.mes.n ? 'Este mês: ' + dados.mes.n + (dados.mes.n === 1 ? ' venda, ' : ' vendas, ') + reais(dados.mes.total) : 'Nenhuma venda este mês ainda.';
filtros.innerHTML = Object.keys(NOMES).map((k) => '<button type="button" class="filtro" data-f="' + k + '" aria-pressed="' + (k === filtro && !busca.value.trim() ? 'true' : 'false') + '">' + NOMES[k] + (c[k] ? ' <b>' + c[k] + '</b>' : '') + '</button>').join('');
lista.innerHTML = dados.pedidos.length ? dados.pedidos.map(cartao).join('') : '<p class="painel__vazio">' + (busca.value.trim() ? 'Nenhum pedido com "' + e(busca.value.trim()) + '".' : VAZIO[filtro]) + '</p>';
doc.title = (c.fazer ? '(' + c.fazer + ') ' : '') + 'Painel da loja | Lilla em 3D';
const f = $('[data-faltas]');
f.hidden = !dados.faltas.length;
if (dados.faltas.length) f.innerHTML = '<details' + (dados.modo === 'teste' ? '' : ' open') + '><summary>Falta para vender de verdade: ' + dados.faltas.length + (dados.faltas.length === 1 ? ' coisa' : ' coisas') + '<span class="sanfona__icone" aria-hidden="true"></span></summary><ul>' + dados.faltas.map((k) => '<li><strong>' + FALTAS[k][0] + '</strong><span>' + FALTAS[k][1] + '</span></li>').join('') + '</ul></details>';
$('[data-sair]').hidden = dados.faltas.includes('senha');
}
async function carregar(quieto) {
const minha = ++vez;
clearTimeout(relogio);
if (!quieto) lista.setAttribute('aria-busy', 'true');
try {
const d = await api('painel/pedidos?filtro=' + filtro + (busca.value.trim() ? '&busca=' + encodeURIComponent(busca.value.trim()) : ''));
if (minha !== vez) return;
dados = d; erro.hidden = true; entrar.hidden = true; dentro.hidden = false;
pintar();
if (aberta !== aba) mostrar(aba);
} catch (x) {
if (minha !== vez) return;
if (x.status === 401) { aberta = ''; dentro.hidden = true; entrar.hidden = false; entrar.elements.senha.focus(); return; }
dentro.hidden = false; erro.textContent = x.message; erro.hidden = false;
if (aberta !== aba) mostrar('pedidos');
} finally { if (minha === vez) { lista.removeAttribute('aria-busy'); $('[data-abrindo]').hidden = true; relogio = setTimeout(() => { if (!doc.hidden && !janela.open) carregar(true); }, 60000); } }
}
const achar = (n) => dados.pedidos.find((p) => p.numero === n);
const linhaDado = (nome, valor) => (valor ? '<div><dt>' + nome + '</dt><dd>' + valor + '</dd></div>' : '');
function abrir(p) {
const en = p.entrega.endereco, s = passo(p), cx = p.entrega.caixa, cpf = p.cliente.cpf, g = p.pagamento;
const MEIO = { pix: 'Pix', cartao: 'Cartão', fora: 'Recebido por fora' }, ESTADO = { aprovado: 'pago', pendente: 'esperando', analise: 'em análise', recusado: 'recusado', vencido: 'vencido', erro: 'não abriu', incompleto: 'veio a menos', devolvido: 'devolvido' };
const outros = { aguardando: [['pago', 'Recebi por fora'], ['cancelado', 'Cancelar']], pago: [['cancelado', 'Cancelar']], producao: [['pago', 'Voltar para a fila'], ['cancelado', 'Cancelar']], pronto: [['producao', 'Voltar para produção'], ['cancelado', 'Cancelar']], enviado: [['pronto', 'Não saiu ainda']], entregue: [['enviado', 'Não chegou ainda']], cancelado: [[g.estado === 'aprovado' ? 'pago' : 'aguardando', 'Reabrir']] }[p.situacao] || [];
ficha = p;
janela.innerHTML = '<div class="janela__caixa"><header><h2>' + p.numero + '</h2><span class="selo-situacao selo-situacao--' + p.situacao + '">' + SITUACAO[p.situacao] + '</span><button class="sacola__fechar" type="button" data-fechar aria-label="Fechar">' + ICONE.fechar + '</button></header><div class="janela__corpo">' + avisos(p) + itens(p)
+ '<dl class="dados">' + linhaDado('Cliente', e(p.cliente.nome)) + linhaDado('WhatsApp', p.cliente.telefone && '<a href="' + para(p) + '">' + fone(p.cliente.telefone) + '</a>') + linhaDado('E-mail', e(p.cliente.email))
+ linhaDado('Entrega', e(p.entrega.nome) + (p.situacao === 'aguardando' ? '' : ', chega até ' + dia(p.entrega.ate)))
+ (en && en.rua ? linhaDado('Endereço', e(en.rua + ', ' + en.numero + (en.complemento ? ', ' + en.complemento : '')) + '<br>' + e(en.bairro + ', ' + en.cidade + ', ' + en.uf) + '<br>CEP ' + L.mascaraCep(en.cep) + ' <button class="botao-texto" type="button" data-copiar="' + e([p.cliente.nome, en.rua + ', ' + en.numero + (en.complemento ? ', ' + en.complemento : ''), en.bairro, en.cidade + ', ' + en.uf, 'CEP ' + L.mascaraCep(en.cep)].join('\n')) + '">Copiar</button>') : '')
+ (cpf ? linhaDado('CPF, para a etiqueta', '<span data-cpf>***.***.***-' + cpf.slice(-2) + '</span> <button class="botao-texto" type="button" data-mostrar="' + cpf + '">Mostrar</button>') : '')
+ (cx ? linhaDado('Caixa', cx.comprimento + ' x ' + cx.largura + ' x ' + cx.altura + ' cm, ' + cx.gramas + ' g') : '') + linhaDado('Rastreio', e(p.rastreio)) + linhaDado('Recado do cliente', e(p.recado)) + presente(p)
+ linhaDado('Pagamento', (MEIO[g.meio] || g.meio) + ', ' + (ESTADO[g.estado] || g.estado) + (g.pagoEm ? ' ' + quando(g.pagoEm) : '')) + linhaDado('Conta', 'Peças ' + reais(p.subtotal) + (p.desconto ? ' - desconto ' + reais(p.desconto) + (cupomDe(p) ? ' (cupom ' + e(cupomDe(p)) + ')' : '') : '') + ' + entrega ' + reais(p.frete) + ' = <strong>' + reais(p.total) + '</strong>') + '</dl>'
+ (['cancelado', 'devolvido'].includes(p.situacao) && g.estado === 'aprovado' ? '<p class="aviso-erro">O dinheiro só volta se você devolver no Mercado Pago. O painel não devolve sozinho.</p>' : '')
+ '<div class="janela__extras" data-extras hidden></div><p class="janela__recado" role="status" data-recado hidden></p>'
+ '<form class="janela__nota" data-nota><label class="campo__rotulo" for="j-nota">Anotação só nossa</label><textarea class="campo__entrada" id="j-nota" name="nota" rows="2" maxlength="500">' + e(p.nota) + '</textarea><button class="botao-texto" type="submit">Guardar anotação</button></form>'
+ '<p class="aviso-erro" role="alert" hidden></p><div class="janela__botoes">' + (s ? '<button class="botao botao--primario" type="button" data-ir="' + s[0] + '">' + s[1] + '</button>' : '') + (p.cliente.telefone ? '<a class="botao botao--contorno" href="' + e(para(p, recado(p))) + '" target="_blank" rel="noopener">' + ICONE.mensagem + 'Avisar no WhatsApp</a>' : '') + '</div>'
+ '<p class="janela__outros">' + outros.map((o) => '<button class="botao-texto" type="button" data-ir="' + o[0] + '">' + o[1] + '</button>').join('') + (['entregue', 'cancelado', 'devolvido'].includes(p.situacao) && !p.apagado ? '<button class="botao-texto" type="button" data-apagar>Apagar os dados da pessoa</button>' : '') + '</p>'
+ '<details class="pedido__mais"><summary>Histórico<span class="sanfona__icone" aria-hidden="true"></span></summary><ul class="historico">' + p.historico.map((h) => '<li><span>' + quando(h.quando) + '</span> ' + SITUACAO[h.situacao] + '</li>').join('') + '</ul></details></div></div>';
porAcoes(p);
if (!janela.open) janela.showModal();
}
function porAcoes(p) {
const bloco = janela.querySelector('[data-extras]'), recadoNaFicha = janela.querySelector('[data-recado]');
const avisar = (t, tipo) => {
const ruim = tipo === 'erro' || t instanceof Error, alvo = ruim ? janela.querySelector('.janela__corpo > .aviso-erro[role="alert"]') : recadoNaFicha;
alvo.textContent = t instanceof Error ? t.message : t || ''; alvo.hidden = !alvo.textContent;
if (!alvo.hidden) alvo.scrollIntoView({ block: 'nearest' });
};
const refazer = async (novo) => {
if (!novo || !novo.numero) { try { novo = (await api('painel/pedidos?busca=' + p.numero)).pedidos.find((x) => x.numero === p.numero); } catch (x) { avisar(x); return; } }
if (novo && janela.open && ficha.numero === novo.numero) abrir(novo);
carregar(true);
};
P.acoes.forEach((fazer) => {
const lugar = doc.createElement('div'), por = (x) => { if (!(x instanceof Node)) return; lugar.appendChild(x); bloco.hidden = false; const rep = x.matches && x.matches('.cartao-presente') && janela.querySelector('[data-presente]'); if (rep) rep.closest('dl > div').remove(); /* o recado já veio no bloco do presente */ }, falhou = (x) => console.error('painel', x);
lugar.className = 'janela__extra'; bloco.appendChild(lugar);
try { const r = fazer(p, { api, refazer, avisar }); if (r && r.then) r.then(por, falhou); else por(r); } catch (x) { falhou(x); }
});
}
function perguntar(titulo, texto, botao, campo) {
return new Promise((ok) => {
const d = doc.createElement('dialog');
d.className = 'pergunta';
d.innerHTML = '<form method="dialog"><h2>' + titulo + '</h2>' + (texto ? '<p>' + texto + '</p>' : '') + (campo ? '<label class="campo"><span class="campo__rotulo">' + campo + '</span><input class="campo__entrada campo__entrada--nome" name="valor" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"></label>' : '') + '<div class="janela__botoes"><button class="botao botao--primario" value="sim">' + botao + '</button><button class="botao botao--contorno" value="nao">Voltar</button></div></form>';
doc.body.appendChild(d);
d.addEventListener('close', () => { const v = d.returnValue === 'sim' ? (campo ? d.querySelector('input').value.trim() : true) : null; d.remove(); ok(v); });
d.showModal();
});
}
async function mandar(numero, corpo) {
const avisoJanela = janela.open && janela.querySelector('.janela__corpo > .aviso-erro[role="alert"]');
try {
const d = await api('painel/pedido', { numero, ...corpo });
if (janela.open) abrir(d.pedido);
carregar(true);
return true;
} catch (x) {
if (x.status === 401) { janela.close(); carregar(); return false; }
const alvo = avisoJanela || erro; alvo.textContent = x.message; alvo.hidden = false; alvo.scrollIntoView({ block: 'nearest' });
return false;
}
}
async function ir(p, destino) {
if (destino === 'enviado' && p.entrega.tipo === 'correios') {
const r = await perguntar('Postado nos Correios', 'O cliente vê o código na página do pedido.', 'Marcar como postado', 'Código de rastreio');
if (r === null) return;
await mandar(p.numero, { acao: 'situacao', para: destino, rastreio: r }); return;
}
if (destino === 'cancelado') { if (!(await perguntar('Cancelar o pedido ' + p.numero + '?', p.pagamento.estado === 'aprovado' ? 'O painel não devolve o dinheiro: isso é feito no Mercado Pago.' : 'O cliente vai ver que foi cancelado.', 'Cancelar o pedido'))) return; }
if (destino === 'pago' && p.situacao === 'aguardando') { if (!(await perguntar('Marcar como pago?', 'Use quando o dinheiro chegou por fora do site: ' + reais(p.total) + '.', 'Marcar como pago'))) return; }
await mandar(p.numero, { acao: 'situacao', para: destino });
}
async function copiarDe(b) {
try { await navigator.clipboard.writeText(b.dataset.copiar); const t = b.textContent; b.textContent = 'Copiado'; setTimeout(() => { b.textContent = t; }, 2000); } catch (x) { b.textContent = 'Não deu para copiar'; }
}
const barra = $('[data-abas]'), outra = $('[data-outra]'), dosPedidos = $('[data-pedidos]');
const abas = [{ id: 'pedidos', nome: 'Pedidos' }].concat(P.abas.slice().sort((a, b) => (ORDEM.indexOf(a.id) + 1 || 99) - (ORDEM.indexOf(b.id) + 1 || 99)));
let aba = abas.some((a) => a.id === location.hash.slice(1)) ? location.hash.slice(1) : 'pedidos', aberta = '', vezAba = 0;
barra.innerHTML = abas.map((a) => '<button class="aba" type="button" role="tab" id="t-' + a.id + '" data-aba="' + a.id + '" aria-controls="' + (a.id === 'pedidos' ? 'aba-pedidos' : 'aba-outra') + '">' + e(a.nome) + '</button>').join('');
barra.hidden = abas.length < 2;
async function mostrar(id, foco) {
const a = abas.find((x) => x.id === id) || abas[0], minha = ++vezAba;
aba = aberta = a.id;
barra.querySelectorAll('.aba').forEach((b) => { const sim = b.dataset.aba === aba; b.setAttribute('aria-selected', sim); b.tabIndex = sim ? 0 : -1; if (sim) { b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (foco) b.focus(); } });
history.replaceState(null, '', location.pathname + location.search + (aba === 'pedidos' ? '' : '#' + aba));
dosPedidos.hidden = aba !== 'pedidos'; outra.hidden = aba === 'pedidos'; outra.textContent = '';
if (aba === 'pedidos') return;
outra.setAttribute('aria-labelledby', 't-' + aba);
const el = doc.createElement('div');
outra.appendChild(el); el.innerHTML = '<p class="acompanha__espera">Abrindo…</p>';
try { await a.abrir(el, api); } catch (x) {
if (minha !== vezAba) return;
if (x.status === 401) { aberta = ''; carregar(); return; }
el.innerHTML = '<p class="aviso-erro" role="alert">' + e(x.message) + '</p>';
}
}
barra.addEventListener('click', (ev) => { const b = ev.target.closest('[data-aba]'); if (b) mostrar(b.dataset.aba); });
barra.addEventListener('keydown', (ev) => {
const i = abas.findIndex((a) => a.id === aba), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[ev.key];
if (n !== undefined) { ev.preventDefault(); mostrar(abas[(n + abas.length) % abas.length].id, true); }
});
Object.assign(P, { perguntar, mostrar, sair: () => { aberta = ''; carregar(); } });
lista.addEventListener('click', (ev) => {
const c = ev.target.closest('[data-copiar]');
if (c) { copiarDe(c); return; }
const cartaz = ev.target.closest('[data-numero]'), p = cartaz && achar(cartaz.dataset.numero);
if (!p) return;
const b = ev.target.closest('[data-ir]');
if (b) { ir(p, b.dataset.ir); return; }
if (ev.target.closest('[data-ver]')) abrir(p);
});
janela.addEventListener('click', async (ev) => {
if (ev.target === janela || ev.target.closest('[data-fechar]')) { janela.close(); return; }
const p = ficha, c = ev.target.closest('[data-copiar]'), m = ev.target.closest('[data-mostrar]'), b = ev.target.closest('[data-ir]');
if (c) { copiarDe(c); return; }
if (m) { const n = m.dataset.mostrar; janela.querySelector('[data-cpf]').textContent = n.slice(0, 3) + '.' + n.slice(3, 6) + '.' + n.slice(6, 9) + '-' + n.slice(9); m.remove(); return; }
if (!p) return;
if (b) { ir(p, b.dataset.ir); return; }
if (ev.target.closest('[data-apagar]')) { if (await perguntar('Apagar os dados de ' + e(p.cliente.nome) + '?', 'Somem o nome, o telefone, o e-mail, o CPF, o endereço e o nome gravado. A conta do pedido fica. Não tem volta.', 'Apagar os dados')) mandar(p.numero, { acao: 'apagar' }); }
});
janela.addEventListener('submit', (ev) => { if (ev.target.matches('[data-nota]')) { ev.preventDefault(); mandar(ficha.numero, { acao: 'nota', nota: ev.target.elements.nota.value }); } });
filtros.addEventListener('click', (ev) => { const b = ev.target.closest('[data-f]'); if (b) { filtro = b.dataset.f; busca.value = ''; carregar(); } });
let espera = 0;
busca.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => carregar(), 350); });
entrar.addEventListener('submit', async (ev) => {
ev.preventDefault();
const a = entrar.querySelector('.aviso-erro'), b = entrar.querySelector('button');
a.hidden = true; b.disabled = true;
try { await api('painel/entrar', { senha: entrar.elements.senha.value }); entrar.reset(); await carregar(); } catch (x) { a.textContent = x.message; a.hidden = false; } finally { b.disabled = false; }
});
$('[data-sair]').addEventListener('click', async () => { try { await api('painel/sair', {}); } catch (x) { /* já saiu */ } dados = null; carregar(); });
doc.addEventListener('visibilitychange', () => { if (!doc.hidden && !janela.open) carregar(true); });
carregar();
})();
