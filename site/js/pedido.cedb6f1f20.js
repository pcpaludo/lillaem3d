(function () {
'use strict';
const L = window.Lilla, doc = document;
if (!L) return;
const { reais, e, dia, api, ICONE, DADOS } = L;
const url = new URL(location.href), numero = (url.searchParams.get('p') || '').toUpperCase(), chave = url.searchParams.get('c') || '';
const endereco = 'p=' + encodeURIComponent(numero) + '&c=' + encodeURIComponent(chave);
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
const foto = L.foto(l), esc = [l.opcao && l.opcao.nome, l.gravar && 'Nome: ' + l.gravar, l.liso && 'Sem nome', l.selos && 'Selos: ' + l.selos.map((s) => s.nome).join(', ')].filter(Boolean);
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
window.addEventListener('pageshow', (ev) => { if (ev.persisted) olhar(); });
if (url.searchParams.size > 2 || url.searchParams.has('volta')) history.replaceState(null, '', '/pedido/?' + endereco);
olhar();
})();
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
function extras(p, aberto) {
const contas = aberto.querySelector('.resumo .contas');
if (!contas) return;
if (p.desconto && !contas.querySelector('[data-desconto]')) {
const codigo = p.cupom && (p.cupom.codigo || (typeof p.cupom === 'string' ? p.cupom : ''));
contas.insertAdjacentHTML('beforeend', '<div data-desconto><dt>' + (codigo ? 'Cupom ' + e(codigo) : 'Desconto') + '</dt><dd>- ' + reais(p.desconto) + '</dd></div>');
}
if (p.presente && p.presente.sim) contas.insertAdjacentHTML('beforebegin', '<div class="cartao-presente"><strong>É presente</strong>' + (p.presente.mensagem ? '<span>No cartão vai escrito:</span><q>' + e(p.presente.mensagem) + '</q>' : '<span>A caixa vai sem o preço e sem cartão.</span>') + '</div>');
}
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
async function avaliar(p, endereco, aberto) {
if (quadro && dequem === p.numero) { por(aberto); return; }
let d;
try { d = await api('pedido/avaliar?' + endereco); } catch (x) { return; }
if (!d.pecas.length || quadro) return;
dequem = p.numero;
quadro = doc.createElement('section');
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
+ '<div class="avaliar__texto" hidden><div class="campo"><div class="campo__cima"><label class="campo__rotulo" for="av-' + i + '">Conte como ficou</label><span class="campo__conta" aria-hidden="true">0 de ' + letras + '</span></div><textarea class="campo__entrada" id="av-' + i + '" name="texto" rows="3" maxlength="' + letras + '" aria-describedby="av-dica-' + i + '"></textarea><p class="campo__dica" id="av-dica-' + i + '">Opcional, até ' + letras + ' letras. Não escreva telefone nem endereço: o texto vai para o site.</p></div>'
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
