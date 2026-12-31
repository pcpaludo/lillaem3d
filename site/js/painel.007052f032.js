
(function () {
'use strict';
<<<<<<<< HEAD:site/js/painel.49975633d7.js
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
========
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
>>>>>>>> loja-envio:site/js/painel.007052f032.js
})();
(function () {
'use strict';
const L = window.Lilla, doc = document, caixa = doc.querySelector('[data-painel]');
if (!L || !caixa) return;
const { reais, e, dia, api, ICONE, PRODUTOS } = L;
const $ = (s) => caixa.querySelector(s), janela = doc.querySelector('[data-janela]'), entrar = $('[data-entrar]'), dentro = $('[data-dentro]'), lista = $('[data-lista]'), erro = $('[data-erro]'), filtros = $('[data-filtros-painel]'), busca = doc.getElementById('p-busca');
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
const foto = PRODUTOS[l.slug] && PRODUTOS[l.slug].foto;
return '<li>' + (foto ? '<img src="' + foto + '" alt="" width="56" height="56" loading="lazy">' : '') + '<div><span>' + l.qtd + ' x ' + e(l.nome) + (l.opcao ? ', ' + e(l.opcao.nome) : '') + '</span>' + (l.gravar ? '<strong class="gravar">' + e(l.gravar) + '</strong><button class="botao-texto" type="button" data-copiar="' + e(l.gravar) + '">Copiar nome</button>' : '') + (l.liso ? '<strong>Sem nome</strong>' : '') + (l.selos ? '<strong>Selos: ' + l.selos.map((s) => e(s.nome)).join(', ') + '</strong>' : '') + '</div></li>';
}).join('') + '</ul>';
}
const entrega = (p) => (p.entrega.tipo === 'correios' ? p.entrega.nome + ', ' + p.entrega.endereco.cidade + ', ' + p.entrega.endereco.uf : p.entrega.nome);
function cartao(p) {
const s = passo(p);
return '<article class="ficha-pedido" data-numero="' + p.numero + '"><header><strong>' + p.numero + '</strong><span>' + quando(p.criado) + '</span><span class="selo-situacao selo-situacao--' + p.situacao + '">' + SITUACAO[p.situacao] + '</span></header>' + avisos(p) + itens(p)
+ '<p class="ficha-pedido__quem">' + e(p.cliente.nome) + '<br>' + e(entrega(p)) + '</p><p class="ficha-pedido__conta">' + (p.sai && ['pago', 'producao', 'pronto'].includes(p.situacao) ? '<span' + (p.atrasado ? ' class="atrasado"' : '') + '>' + (p.atrasado ? 'Atrasado: era até ' : 'Sai até ') + dia(p.sai) + '</span>' : '<span></span>') + '<strong>' + reais(p.total) + '</strong></p>'
+ (p.nota ? '<p class="ficha-pedido__nota">' + e(p.nota) + '</p>' : '') + '<div class="ficha-pedido__botoes">' + (s ? '<button class="botao botao--primario botao--pequeno" type="button" data-ir="' + s[0] + '">' + s[1] + '</button>' : '') + '<button class="botao botao--contorno botao--pequeno" type="button" data-ver>Ver tudo</button></div></article>';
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
doc.title = (c.fazer ? '(' + c.fazer + ') ' : '') + 'Painel de pedidos | Lilla em 3D';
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
} catch (x) {
if (minha !== vez) return;
if (x.status === 401) { dentro.hidden = true; entrar.hidden = false; entrar.elements.senha.focus(); return; }
dentro.hidden = false; erro.textContent = x.message; erro.hidden = false;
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
+ (cx ? linhaDado('Caixa', cx.comprimento + ' x ' + cx.largura + ' x ' + cx.altura + ' cm, ' + cx.gramas + ' g') : '') + linhaDado('Rastreio', e(p.rastreio)) + linhaDado('Recado do cliente', e(p.recado))
+ linhaDado('Pagamento', (MEIO[g.meio] || g.meio) + ', ' + (ESTADO[g.estado] || g.estado) + (g.pagoEm ? ' ' + quando(g.pagoEm) : '')) + linhaDado('Conta', 'Peças ' + reais(p.subtotal) + ' + entrega ' + reais(p.frete) + ' = <strong>' + reais(p.total) + '</strong>') + '</dl>'
+ (['cancelado', 'devolvido'].includes(p.situacao) && g.estado === 'aprovado' ? '<p class="aviso-erro">O dinheiro só volta se você devolver no Mercado Pago. O painel não devolve sozinho.</p>' : '')
+ '<form class="janela__nota" data-nota><label class="campo__rotulo" for="j-nota">Anotação só nossa</label><textarea class="campo__entrada" id="j-nota" name="nota" rows="2" maxlength="500">' + e(p.nota) + '</textarea><button class="botao-texto" type="submit">Guardar anotação</button></form>'
+ '<p class="aviso-erro" role="alert" hidden></p><div class="janela__botoes">' + (s ? '<button class="botao botao--primario" type="button" data-ir="' + s[0] + '">' + s[1] + '</button>' : '') + (p.cliente.telefone ? '<a class="botao botao--contorno" href="' + e(para(p, recado(p))) + '" target="_blank" rel="noopener">' + ICONE.mensagem + 'Avisar no WhatsApp</a>' : '') + '</div>'
+ '<p class="janela__outros">' + outros.map((o) => '<button class="botao-texto" type="button" data-ir="' + o[0] + '">' + o[1] + '</button>').join('') + (['entregue', 'cancelado', 'devolvido'].includes(p.situacao) && !p.apagado ? '<button class="botao-texto" type="button" data-apagar>Apagar os dados da pessoa</button>' : '') + '</p>'
+ '<details class="pedido__mais"><summary>Histórico<span class="sanfona__icone" aria-hidden="true"></span></summary><ul class="historico">' + p.historico.map((h) => '<li><span>' + quando(h.quando) + '</span> ' + SITUACAO[h.situacao] + '</li>').join('') + '</ul></details></div></div>';
if (!janela.open) janela.showModal();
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
