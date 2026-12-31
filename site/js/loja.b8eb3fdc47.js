(function () {
'use strict';
const doc = document, raiz = doc.documentElement;
const DADOS = {"modo":"teste","zap":"5566992096109","maximo":9,"prazo":{"pronta":1,"encomenda":3},"sinop":{"retirar":0,"entregar":0},"cidade":"Sinop","produtos":{"mini-jesus-com-ovelhinha":{"nome":"Mini Jesus com ovelhinha","url":"/pecas/mini-jesus-com-ovelhinha/","foto":"/img/nicho-mini-jesus-160.01d2c833.jpg","preco":null,"pronta":true,"opcoes":[{"id":"1","nome":"1 peça","preco":1500,"pecas":1},{"id":"3","nome":"Kit com 3","preco":3490,"pecas":3},{"id":"5","nome":"Kit com 5","preco":4990,"pecas":5}]},"cruz-florida-com-nome":{"nome":"Cruz florida com nome","url":"/pecas/cruz-florida-com-nome/","foto":"/img/nicho-cruz-florida-160.1192a6eb.jpg","preco":3000,"pronta":false,"campo":{"maximo":12,"liso":"Quero sem nome"}},"suporte-de-controle-onda":{"nome":"Suporte de controle Onda com nome","url":"/pecas/suporte-de-controle-onda/","foto":"/img/nicho-onda-160.5dab95a1.jpg","preco":3500,"pronta":false,"campo":{"maximo":13,"liso":"Quero sem nome"}},"porta-controle-de-parede":{"nome":"Porta-controle de parede, 3 lugares","url":"/pecas/porta-controle-de-parede/","foto":"/img/nicho-porta-controle-160.1d95d82b.jpg","preco":3000,"pronta":false,"selos":{"tv":"TV","ar":"Ar","som":"Som","luz":"Luz"}},"estojo-com-nome":{"nome":"Estojo com o seu nome","url":"/pecas/estojo-com-nome/","foto":"/img/nicho-estojo-160.dc1f571f.jpg","preco":3000,"pronta":false,"campo":{"maximo":13,"liso":"Quero sem nome"}}}};
const ICONE = {"menos":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\"/></svg>","mais":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 5v14M5 12h14\"/></svg>","lixeira":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4.500 6.750h15M9.500 6.500V4.250h5V6.500M6.500 6.750l.8 12.500a1.500 1.500 0 0 0 1.500 1.400h6.400a1.500 1.500 0 0 0 1.500-1.400l.8-12.500M10.250 10.750v6M13.750 10.750v6\"/></svg>","fechar":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 6l12 12M18 6 6 18\"/></svg>","check":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>","qr":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3.5\" y=\"3.5\" width=\"6.5\" height=\"6.5\" rx=\"1\"/><rect x=\"14\" y=\"3.5\" width=\"6.5\" height=\"6.5\" rx=\"1\"/><rect x=\"3.5\" y=\"14\" width=\"6.5\" height=\"6.5\" rx=\"1\"/><path d=\"M14 14h2.5v2.5M20.500 14v3M14 20.500h3M20.500 20.500h-.8\"/></svg>","cartao":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.75\" y=\"5.25\" width=\"18.5\" height=\"13.5\" rx=\"2.25\"/><path d=\"M2.75 9.75h18.5M6.5 14.75h3.5\"/></svg>","copiar":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"8.5\" y=\"8.5\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M15.500 5.500a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2\"/></svg>","local":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z\"/><circle cx=\"12\" cy=\"10\" r=\"2.4\"/></svg>","caminhao":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.5 6.25h11.25v10H2.5z\"/><path d=\"M13.75 9.75h3.9l3.35 3.5v3h-7.25\"/><circle cx=\"6.75\" cy=\"17.5\" r=\"1.9\"/><circle cx=\"17\" cy=\"17.5\" r=\"1.9\"/></svg>","casa":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.5 11 12 4l8.5 7\"/><path d=\"M5.5 9.5V20h13V9.5\"/><path d=\"M10 20v-5h4v5\"/></svg>","mensagem":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4.2A8.5 8.5 0 1 1 20.5 11.5z\"/></svg>","relogio":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.75\"/><path d=\"M12 7.25V12l3.25 2\"/></svg>","sacola":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5.6 8.25h12.8l1.1 11a1.6 1.6 0 0 1-1.6 1.75H6.1a1.6 1.6 0 0 1-1.6-1.75z\"/><path d=\"M8.5 11V7a3.5 3.5 0 0 1 7 0v4\"/></svg>","cadeado":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4.75\" y=\"10.750\" width=\"14.500\" height=\"9.750\" rx=\"2\"/><path d=\"M8 10.750V7.500a4 4 0 0 1 8 0v3.250\"/></svg>","selo-tv":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"currentColor\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4.500\" y=\"9\" width=\"15\" height=\"10\" rx=\"2\"/><path d=\"M8.500 4.500L12 8.500l3.500-4\" fill=\"none\"/></svg>","selo-ar":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500M3.900 11l3.400-.900-.900-3.400M20.100 13l-3.400.900.900 3.400M20.100 11l-3.400-.900.900-3.400M3.900 13l3.400.900-.900 3.400\"/></svg>","selo-som":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 9.500h3L12 5v14l-5-4.500H4z\" fill=\"currentColor\"/><path d=\"M15.500 9a4.250 4.250 0 0 1 0 6M18.250 6.500a7.750 7.750 0 0 1 0 11\"/></svg>","selo-luz":"<svg aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3.500a6 6 0 0 1 3.600 10.800c-.700.550-1.100 1.300-1.100 2.200h-5c0-.900-.400-1.650-1.100-2.200A6 6 0 0 1 12 3.500z\" fill=\"currentColor\"/><path d=\"M9.750 19.500h4.500M10.750 21.500h2.500\"/></svg>"};
const PRODUTOS = DADOS.produtos, TESTE = DADOS.modo === 'teste';
const reserva = {};
const memoria = {
ler(k) { try { const v = localStorage.getItem(k); return v === null ? reserva[k] ?? null : v; } catch (e) { return reserva[k] ?? null; } },
por(k, v) { reserva[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* fica só nesta página */ } },
tirar(k) { delete reserva[k]; try { localStorage.removeItem(k); } catch (e) { /* nada */ } },
};
const reais = (c) => 'R$\u00a0' + (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100));
const e = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const digitos = (t) => String(t || '').replace(/\D/g, '');
const zap = (texto) => 'https://wa.me/' + DADOS.zap + '?text=' + encodeURIComponent(texto);
const uteis = (n) => n + (n === 1 ? ' dia útil' : ' dias úteis');
let codigo = '';
if (TESTE) {
const url = new URL(location.href), dado = url.searchParams.get('teste');
if (dado && /^[\w-]{6,40}$/.test(dado)) { memoria.por('lilla-teste', dado); url.searchParams.delete('teste'); history.replaceState(null, '', url.pathname + url.search + url.hash); }
codigo = memoria.ler('lilla-teste');
if (!codigo) { codigo = 't' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8); memoria.por('lilla-teste', codigo); }
}
async function api(caminho, corpo) {
let r, d;
const cabeca = {};
if (corpo !== undefined) cabeca['Content-Type'] = 'application/json';
if (codigo) cabeca['X-Loja-Teste'] = codigo;
const espera = new AbortController(), relogio = setTimeout(() => espera.abort(), 30000);
try {
r = await fetch('/api/' + caminho, { method: corpo === undefined ? 'GET' : 'POST', headers: cabeca, body: corpo === undefined ? undefined : JSON.stringify(corpo), signal: espera.signal, credentials: 'same-origin' });
d = await r.json();
} catch (erro) {
throw Object.assign(new Error(navigator.onLine === false ? 'Você está sem internet. Conecte e tente de novo.' : 'Não conseguimos falar com a loja. Tente de novo.'), { rede: true });
} finally { clearTimeout(relogio); }
if (!r.ok) throw Object.assign(new Error(d.erro || 'Algo não funcionou. Tente de novo.'), { status: r.status, dados: d });
return d;
}
const CHAVE = 'lilla-sacola';
const igual = (a, b) => ['slug', 'opcao', 'nome', 'liso'].every((k) => (a[k] || '') === (b[k] || '')) && (a.selos || []).join() === (b.selos || []).join();
const ouvintes = [];
const sacola = {
ler() {
let v = [];
try { v = JSON.parse(memoria.ler(CHAVE) || '[]'); } catch (erro) { v = []; }
return (Array.isArray(v) ? v : []).filter((x) => {
const p = x && PRODUTOS[x.slug];
return p && x.qtd >= 1 && (!p.opcoes || p.opcoes.some((o) => o.id === x.opcao)) && (!p.selos || (x.selos || []).every((s) => p.selos[s]));
});
},
gravar(v) { memoria.por(CHAVE, JSON.stringify(v)); ouvintes.forEach((f) => f(v)); },
por(item, exato) {
const v = sacola.ler(), ja = v.find((x) => igual(x, item));
const total = v.filter((x) => x.slug === item.slug && x !== ja).reduce((s, x) => s + x.qtd, 0), nova = ja && !exato ? ja.qtd + item.qtd : item.qtd;
if (total + nova > DADOS.maximo) return false;
if (ja) ja.qtd = nova; else v.push(item);
sacola.gravar(v);
return true;
},
quantidade(i, n) {
const v = sacola.ler();
if (!v[i]) return true;
const outras = v.reduce((s, x, k) => s + (x.slug === v[i].slug && k !== i ? x.qtd : 0), 0);
if (n > 0 && outras + n > DADOS.maximo) return false;
if (n < 1) v.splice(i, 1); else v[i].qtd = n;
sacola.gravar(v);
return true;
},
limpar() { sacola.gravar([]); },
contar: (v) => (v || sacola.ler()).reduce((s, x) => s + x.qtd, 0),
subtotal: (v) => (v || sacola.ler()).reduce((s, x) => s + sacola.preco(x) * x.qtd, 0),
preco(x) { const p = PRODUTOS[x.slug]; return p.opcoes ? p.opcoes.find((o) => o.id === x.opcao).preco : p.preco; },
escolhas(x) {
const p = PRODUTOS[x.slug], s = [];
if (p.opcoes) s.push(p.opcoes.find((o) => o.id === x.opcao).nome);
if (x.nome) s.push('Nome: ' + x.nome);
if (x.liso) s.push('Sem nome');
if (x.selos) s.push('Selos: ' + x.selos.map((k) => p.selos[k]).join(', '));
return s;
},
mudou(f) { ouvintes.push(f); },
mensagem(v) {
v = v || sacola.ler();
return 'Olá! Montei este pedido no site:\n' + v.map((x) => '• ' + x.qtd + ' x ' + PRODUTOS[x.slug].nome + (sacola.escolhas(x).length ? ' (' + sacola.escolhas(x).join('; ') + ')' : '') + ', ' + reais(sacola.preco(x) * x.qtd)).join('\n') + '\nTotal sem a entrega: ' + reais(sacola.subtotal(v));
},
};
window.addEventListener('storage', (ev) => { if (ev.key === CHAVE) { const v = sacola.ler(); ouvintes.forEach((f) => f(v)); } });
function linha(x, i) {
const p = PRODUTOS[x.slug], esc = sacola.escolhas(x);
return '<li class="linha" data-i="' + i + '"><a class="linha__foto" href="' + p.url + '" tabindex="-1" aria-hidden="true"><img src="' + p.foto + '" alt="" width="72" height="72" loading="lazy" decoding="async"></a>'
+ '<div class="linha__meio"><a class="linha__nome" href="' + p.url + '">' + e(p.nome) + '</a>' + esc.map((t) => '<span class="linha__escolha">' + e(t) + '</span>').join('')
+ '<div class="linha__pe"><div class="qtd qtd--pequena" role="group" aria-label="Quantidade de ' + e(p.nome) + '"><button type="button" data-q="-1" aria-label="' + (x.qtd > 1 ? 'Tirar uma' : 'Tirar da sacola') + '">' + (x.qtd > 1 ? ICONE.menos : ICONE.lixeira) + '</button><output>' + x.qtd + '</output><button type="button" data-q="1" aria-label="Pôr mais uma">' + ICONE.mais + '</button></div>'
+ '<strong class="linha__preco">' + reais(sacola.preco(x) * x.qtd) + '</strong></div></div></li>';
}
function mexerNaLinha(ev, aviso) {
const b = ev.target.closest('[data-q]');
if (!b) return false;
const li = b.closest('.linha'), i = Number(li.dataset.i), v = sacola.ler();
if (!v[i]) return false;
const passo = Number(b.dataset.q), nome = PRODUTOS[v[i].slug].nome;
const deu = sacola.quantidade(i, v[i].qtd + passo);
aviso(deu ? '' : maisQueOMaximo(nome));
return true;
}
const maisQueOMaximo = (nome) => 'Acima de ' + DADOS.maximo + ' de ' + nome + ' tem desconto. <a href="' + zap('Olá! Vi no site e quero mais de ' + DADOS.maximo + ' de ' + nome + '. Quanto fica?') + '">Peça o preço no WhatsApp</a>.';
let gaveta = null, antes = null;
function montarGaveta() {
if (gaveta) return gaveta;
gaveta = doc.createElement('dialog');
gaveta.className = 'sacola';
gaveta.setAttribute('aria-labelledby', 'sacola-titulo');
gaveta.innerHTML = '<div class="sacola__caixa"><header class="sacola__topo"><h2 id="sacola-titulo">Sua sacola</h2><button class="sacola__fechar" type="button" data-fechar aria-label="Fechar a sacola">' + ICONE.fechar + '</button></header>'
+ '<div class="sacola__corpo"><p class="sacola__novo" role="status" hidden></p><ul class="linhas"></ul><p class="aviso-erro" role="alert" hidden></p></div>'
+ '<footer class="sacola__pe"><p class="sacola__total"><span>Total das peças</span><strong></strong></p><p class="sacola__nota">A entrega você escolhe na próxima tela.</p>'
+ '<a class="botao botao--primario botao--largo" href="/finalizar/">Fechar pedido</a><button class="botao botao--contorno botao--largo" type="button" data-fechar>Continuar escolhendo</button></footer>'
+ '<div class="sacola__vazia" hidden><p>A sacola está vazia.</p><a class="botao botao--primario" href="/pecas/#comprar">Ver o que comprar</a></div></div>';
doc.body.appendChild(gaveta);
const erro = gaveta.querySelector('.aviso-erro');
gaveta.addEventListener('click', (ev) => {
if (ev.target === gaveta || ev.target.closest('[data-fechar]')) { fecharGaveta(); return; }
mexerNaLinha(ev, (t) => { erro.innerHTML = t; erro.hidden = !t; });
});
gaveta.addEventListener('close', () => { raiz.classList.remove('sem-rolar'); if (antes) antes.focus(); });
return gaveta;
}
function pintarGaveta() {
if (!gaveta) return;
const v = sacola.ler(), foco = doc.activeElement && gaveta.contains(doc.activeElement) ? doc.activeElement.closest('[data-q]') : null;
const onde = foco && [foco.closest('.linha').dataset.i, foco.dataset.q];
gaveta.querySelector('.linhas').innerHTML = v.map(linha).join('');
gaveta.querySelector('.sacola__total strong').textContent = reais(sacola.subtotal(v));
gaveta.querySelector('.sacola__pe').hidden = !v.length;
gaveta.querySelector('.sacola__vazia').hidden = !!v.length;
if (onde) {
const b = gaveta.querySelector('.linha[data-i="' + onde[0] + '"] [data-q="' + onde[1] + '"]') || gaveta.querySelector('[data-q]') || gaveta.querySelector('[data-fechar]');
if (b) b.focus();
}
}
function abrirGaveta(recado) {
if (!window.HTMLDialogElement) { location.href = '/finalizar/'; return; }
montarGaveta();
pintarGaveta();
const novo = gaveta.querySelector('.sacola__novo');
novo.textContent = recado || ''; novo.hidden = !recado;
gaveta.querySelector('.aviso-erro').hidden = true;
antes = doc.activeElement;
raiz.classList.add('sem-rolar');
if (!gaveta.open) gaveta.showModal();
gaveta.querySelector('.sacola__fechar').focus({ preventScroll: true });
}
function fecharGaveta() { if (gaveta && gaveta.open) gaveta.close(); }
const botoes = Array.from(doc.querySelectorAll('[data-abrir-sacola]'));
function pintarBotoes(v) {
const n = sacola.contar(v);
botoes.forEach((b) => {
b.dataset.n = n;
b.querySelector('[data-conta]').textContent = n;
b.setAttribute('aria-label', n ? 'Abrir a sacola, com ' + n + (n === 1 ? ' item' : ' itens') : 'Abrir a sacola, vazia');
});
raiz.classList.toggle('tem-sacola', n > 0);
}
botoes.forEach((b) => { b.hidden = false; b.addEventListener('click', () => abrirGaveta()); });
sacola.mudou(pintarBotoes);
sacola.mudou(pintarGaveta);
pintarBotoes();
const mascaraCep = (t) => { const n = digitos(t).slice(0, 8); return n.length > 5 ? n.slice(0, 5) + '-' + n.slice(5) : n; };
function campoCep(campo) {
campo.addEventListener('input', () => { const fim = campo.selectionStart === campo.value.length; const v = mascaraCep(campo.value); if (v !== campo.value) { campo.value = v; if (fim) campo.setSelectionRange(v.length, v.length); } });
if (!campo.value && memoria.ler('lilla-cep')) campo.value = mascaraCep(memoria.ler('lilla-cep'));
}
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dia = (iso) => { const [a, m, d] = iso.split('-').map(Number), x = new Date(Date.UTC(a, m - 1, d)); return DIAS[x.getUTCDay()] + ', ' + d + ' de ' + MESES[m - 1]; };
doc.querySelectorAll('[data-compra]').forEach((form) => {
const slug = form.dataset.compra, p = PRODUTOS[slug];
if (!p) return;
const total = form.querySelector('[data-total]'), saida = form.querySelector('.qtd output'), erro = form.querySelector('.aviso-erro');
const preco = doc.querySelector('[data-preco]'), precoBarra = doc.querySelector('[data-preco-barra]'), cada = doc.querySelector('[data-cada]');
const campo = form.elements.nome, liso = form.elements.liso, conta = form.querySelector('[data-letras]'), dica = form.querySelector('[data-nome-dica]');
let qtd = 1;
const opcao = () => (p.opcoes ? form.elements.opcao.value : undefined);
const unitario = () => (p.opcoes ? p.opcoes.find((o) => o.id === opcao()).preco : p.preco);
const nome = () => (campo && !(liso && liso.checked) ? campo.value.normalize('NFC').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().toLocaleUpperCase('pt-BR') : '');
const ruins = (t) => Array.from(new Set(Array.from(t).filter((c) => !/[A-ZÀÁÂÃÇÉÊÍÓÔÕÚÜ0-9 &.'-]/.test(c))));
function dizer(t, html) { erro.hidden = !t; if (html) erro.innerHTML = t; else erro.textContent = t; }
function item() {
const x = { slug, qtd };
if (p.opcoes) x.opcao = opcao();
if (p.campo) { if (liso && liso.checked) x.liso = true; else x.nome = nome(); }
if (p.selos) x.selos = Array.from(form.querySelectorAll('[name="selo"]')).map((s) => s.value);
return x;
}
function pintar() {
const u = unitario();
saida.textContent = qtd;
total.textContent = reais(u * qtd);
form.querySelector('[data-menos]').disabled = qtd <= 1;
if (p.opcoes) {
const o = p.opcoes.find((k) => k.id === opcao());
if (preco) preco.textContent = reais(u);
if (cada) cada.textContent = o.pecas > 1 ? o.nome + ', ' + reais(Math.round(u / o.pecas)) + ' cada' : o.nome;
if (precoBarra) precoBarra.textContent = reais(u);
}
form.dispatchEvent(new CustomEvent('escolha', { bubbles: true }));
}
function conferirNome(avisar) {
if (!campo) return true;
const n = nome(), sem = liso && liso.checked, r = ruins(n), passou = Array.from(n).length > p.campo.maximo;
if (conta) conta.textContent = sem ? '' : Array.from(n).length + ' de ' + p.campo.maximo;
const falta = !sem && !n;
const texto = r.length ? 'Não gravamos ' + r.slice(0, 3).join(' ') + '. Use letras, números, espaço e & . \' -' : passou ? 'O nome vai até ' + p.campo.maximo + ' letras, contando os espaços.' : falta && avisar ? 'Escreva o nome que vai na peça, ou marque "' + p.campo.liso + '".' : '';
dica.textContent = texto || dica.dataset.normal;
dica.classList.toggle('campo__dica--erro', !!texto);
campo.setAttribute('aria-invalid', texto ? 'true' : 'false');
form.dispatchEvent(new CustomEvent('nome', { detail: { nome: r.length ? '' : n, liso: sem }, bubbles: true }));
return !(r.length || passou || falta);
}
if (campo) {
campo.addEventListener('input', () => conferirNome());
campo.addEventListener('blur', () => { if (campo.value) campo.value = nome(); });
if (liso) liso.addEventListener('change', () => { campo.disabled = liso.checked; conferirNome(); if (!liso.checked) campo.focus(); });
}
form.querySelectorAll('[name="selo"]').forEach((s) => s.addEventListener('change', () => { const d = s.closest('.selo').querySelector('.selo__disco'); d.innerHTML = ICONE['selo-' + s.value]; }));
form.addEventListener('change', pintar);
form.addEventListener('click', (ev) => {
const b = ev.target.closest('[data-menos], [data-mais]');
if (!b) return;
const n = qtd + (b.hasAttribute('data-mais') ? 1 : -1);
if (n > DADOS.maximo) { dizer(maisQueOMaximo(p.nome), true); return; }
qtd = Math.max(1, n); dizer(''); pintar();
});
function valer() {
if (conferirNome(true)) { dizer(''); return true; }
campo.focus();
return false;
}
form.addEventListener('submit', (ev) => {
ev.preventDefault();
if (!valer()) return;
if (!sacola.por(item(), true)) { dizer(maisQueOMaximo(p.nome), true); return; }
location.href = '/finalizar/';
});
form.querySelector('[data-por]').addEventListener('click', () => {
if (!valer()) return;
if (!sacola.por(item())) { dizer(maisQueOMaximo(p.nome), true); return; }
abrirGaveta(p.nome + ' na sacola.');
});
const barra = doc.querySelector('[data-barra-comprar]');
if (barra) barra.addEventListener('click', (ev) => {
ev.preventDefault();
if (campo && !nome() && !(liso && liso.checked)) { form.scrollIntoView({ block: 'start', behavior: 'smooth' }); campo.focus({ preventScroll: true }); conferirNome(true); return; }
form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
});
window.addEventListener('pageshow', () => { if (campo) { campo.disabled = !!(liso && liso.checked); conferirNome(); } form.querySelectorAll('[name="selo"]').forEach((s) => { s.closest('.selo').querySelector('.selo__disco').innerHTML = ICONE['selo-' + s.value]; }); pintar(); });
pintar();
conferirNome();
const frete = doc.querySelector('[data-frete]');
if (!frete) return;
const cep = frete.elements.cep, onde = frete.querySelector('[data-frete-saida]'), botao = frete.querySelector('button');
let vez = 0, ultimo = '';
campoCep(cep);
async function calcular() {
const n = digitos(cep.value);
if (n.length !== 8) { onde.innerHTML = '<p class="aviso-erro">O CEP tem 8 números.</p>'; cep.focus(); return; }
const minha = ++vez, x = item();
if (p.campo && !x.nome) { x.liso = true; delete x.nome; }
botao.disabled = true; onde.innerHTML = '<p class="calcula__espera">Calculando…</p>';
try {
const d = await api('frete', { cep: n, itens: [x] });
if (minha !== vez) return;
memoria.por('lilla-cep', n); ultimo = n;
onde.innerHTML = '<p class="calcula__lugar">' + e([d.lugar.cidade, d.lugar.uf].filter(Boolean).join(', ')) + '</p><ul class="calcula__lista">' + d.opcoes.map((o) => '<li><span><strong>' + e(o.nome) + '</strong> até ' + dia(o.ate) + '</span><strong>' + (o.preco ? reais(o.preco) : 'Grátis') + '</strong></li>').join('')
+ (d.lugar.sinop ? '<li><span><strong>Retirar com a gente</strong> pronto até ' + dia(d.opcoes[0].ate) + '</span><strong>' + (d.retirar.preco ? reais(d.retirar.preco) : 'Grátis') + '</strong></li>' : '') + '</ul>' + (d.exemplo ? '<p class="calcula__exemplo">Valores de exemplo, só nesta loja em teste.</p>' : '');
} catch (erroFrete) { if (minha === vez) onde.innerHTML = '<p class="aviso-erro">' + e(erroFrete.message) + '</p>'; } finally { if (minha === vez) botao.disabled = false; }
}
frete.addEventListener('submit', (ev) => { ev.preventDefault(); calcular(); });
form.addEventListener('change', () => { if (ultimo) { onde.innerHTML = ''; ultimo = ''; } });
});
window.Lilla = { DADOS, PRODUTOS, ICONE, TESTE, memoria, reais, e, digitos, zap, uteis, dia, api, sacola, linha, mexerNaLinha, campoCep, mascaraCep, abrirGaveta, fecharGaveta };
})();

(function () {
'use strict';
const L = window.Lilla;
<<<<<<<< HEAD:site/js/loja.4529c3c8a1.js
if (!L || navigator.webdriver || navigator.doNotTrack === '1' || navigator.globalPrivacyControl || /^\/(painel|pagamento-teste)\//.test(location.pathname)) return;
const feito = (k) => { try { if (sessionStorage.getItem(k)) return true; sessionStorage.setItem(k, '1'); return false; } catch (e) { return true; } };
const contar = (etapa, mais) => { if (!feito('lilla-ver-' + etapa + (mais && mais.slug ? '-' + mais.slug : ''))) L.api('ver', Object.assign({ etapa }, mais)).catch(() => {}); };
function veio() {
const marca = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
let de = marca;
if (!de) { try { de = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { de = ''; } }
if (!de || de === location.hostname) return 'direto';
const achou = [['google', /google\./], ['instagram', /instagram|^ig$/], ['facebook', /facebook|^fb/], ['whatsapp', /whatsapp|wa\.me/], ['tiktok', /tiktok/]].find(([n, r]) => de.includes(n) || r.test(de));
return achou ? achou[0] : 'outros';
}
contar('visita', { veio: veio() });
const peca = /^\/pecas\/([\w-]+)\/$/.exec(location.pathname);
if (peca && L.PRODUTOS[peca[1]]) contar('peca', { slug: peca[1] });
if (location.pathname === '/finalizar/' && L.sacola.ler().length) contar('fechar');
L.sacola.mudou((v) => { if (v.length) contar('sacola'); });
========
if (!L) return;
const doc = document, e = L.e, INDICE = [{"s":"vaso","nome":"Vaso do seu jeito","preco":"A partir de R$ 25","foto":"/img/vaso-conjunto-160.bfab24db.jpg","url":"/vaso/","tem":"vaso seu jeito presentes decoracao voce escolhe petalas torcao altura cor"},{"s":"mini-jesus-com-ovelhinha","nome":"Mini Jesus com ovelhinha","preco":"3 por R$ 34,90","foto":"/img/mini-jesus-160.c005897b.jpg","url":"/pecas/mini-jesus-com-ovelhinha/","tem":"mini jesus com ovelhinha religiosos sentado beirada olhos fechados colo por"},{"s":"cruz-florida-com-nome","nome":"Cruz florida com nome","preco":"R$ 30","foto":"/img/cruz-florida-160.e8c290d9.jpg","url":"/pecas/cruz-florida-com-nome/","tem":"cruz florida com nome religiosos mesa ramo flores que voce escolher gravado"},{"s":"presepio-minimalista","nome":"Presépio minimalista","preco":"R$ 40","foto":"/img/presepio-160.066d02a6.jpg","url":"/pecas/presepio-minimalista/","tem":"presepio minimalista religiosos maria jose menino jesus numa peca linhas simples"},{"s":"escultura-mulher-com-passaro","nome":"Escultura Mulher com pássaro","preco":"R$ 60","foto":"/img/escultura-160.20ea54b3.jpg","url":"/pecas/escultura-mulher-com-passaro/","tem":"escultura mulher com passaro presentes decoracao uma sentada pousado joelho"},{"s":"suporte-de-controle-onda","nome":"Suporte de controle Onda com nome","preco":"R$ 35","foto":"/img/onda-lado-com-controle-160.b386ff8b.jpg","url":"/pecas/suporte-de-controle-onda/","tem":"suporte controle onda com nome mesa games uma que segura seu ps5 frente"},{"s":"porta-controle-de-parede","nome":"Porta-controle de parede, 3 lugares","preco":"R$ 30","foto":"/img/porta-controle-uso-160.29c93839.jpg","url":"/pecas/porta-controle-de-parede/","tem":"porta controle parede lugares casa para lugar certo som"},{"s":"estojo-com-nome","nome":"Estojo com o seu nome","preco":"R$ 30","foto":"/img/estojo-160.f81c3504.jpg","url":"/pecas/estojo-com-nome/","tem":"estojo com seu nome mesa games rigido tampa que abre deslizando"},{"s":"organizador-4-divisorias","nome":"Organizador de 4 divisórias","preco":"R$ 30","foto":"/img/organizador-controles-tv-160.d06fa70e.jpg","url":"/pecas/organizador-4-divisorias/","tem":"organizador divisorias casa para controles sala ferramentas bancada lapis mesa"},{"s":"nossa-senhora-aparecida-porta-terco","nome":"Nossa Senhora Aparecida porta-terço","preco":"R$ 40","foto":"/img/aparecida-160.fe88e7cf.jpg","url":"/pecas/nossa-senhora-aparecida-porta-terco/","tem":"nossa senhora aparecida porta terco religiosos imagem com uma base frente para guardar"},{"s":"jesus-sentado","nome":"Jesus sentado","preco":"R$ 40","foto":"/img/jesus-sentado-160.a9cbbe11.jpg","url":"/pecas/jesus-sentado/","tem":"jesus sentado religiosos fica beira estante prateleira monitor"},{"s":"dragao-articulado","nome":"Dragão articulado","preco":"R$ 35","foto":"/img/dragao-160.232b2683.jpg","url":"/pecas/dragao-articulado/","tem":"dragao articulado presentes decoracao mexe focinho ponta rabo"},{"s":"cruz-coroa-de-espinhos","nome":"Cruz com coroa de espinhos","preco":"R$ 25","foto":"/img/cruz-espinhos-160.f923b0af.jpg","url":"/pecas/cruz-coroa-de-espinhos/","tem":"cruz com coroa espinhos mesa religiosos manto relevo"},{"s":"porta-cotonete-e-algodao","nome":"Porta-cotonete e algodão","preco":"R$ 25","foto":"/img/porta-cotonete-160.a4b4d48b.jpg","url":"/pecas/porta-cotonete-e-algodao/","tem":"porta cotonete algodao casa para dois potes canelados juntos cada coisa"},{"s":"batata-frita-articulada","nome":"Batata frita articulada","preco":"R$ 25","foto":"/img/batata-160.d2d4ced5.jpg","url":"/pecas/batata-frita-articulada/","tem":"batata frita articulada presentes decoracao caixinha com batatas que mexem"},{"s":"organizador-de-pia","nome":"Organizador de pia","preco":"Pergunte o preço","foto":"/img/organizador-pia-160.af93e35f.jpg","url":"/pecas/organizador-de-pia/","tem":"organizador pia casa para cesto vazado bandeja esponja detergente"},{"s":"caveira-porta-joias","nome":"Caveira porta-joias","preco":"R$ 35","foto":"/img/caveira-160.e623d27e.jpg","url":"/pecas/caveira-porta-joias/","tem":"caveira porta joias presentes decoracao aberta cima para guardar anel brinco moeda"},{"s":"porta-escova-de-dente","nome":"Porta-escova de dente","preco":"R$ 45","foto":"/img/dente-160.8f7574d9.jpg","url":"/pecas/porta-escova-de-dente/","tem":"porta escova dente casa para sorridente que guarda pasta"},{"s":"suporte-para-controle","nome":"Suporte para controle de videogame","preco":"R$ 35","foto":"/img/suporte-controle-160.f87620e5.jpg","url":"/pecas/suporte-para-controle/","tem":"suporte para controle videogame mesa games fica apoiado mao fora"},{"s":"chaveiro-com-logo","nome":"Chaveiro com logo","preco":"10 por R$ 55 a 60","foto":"/img/chaveiros-logo-160.ec110052.jpg","url":"/pecas/chaveiro-com-logo/","tem":"chaveiro com logo sob medida brindes empresa nome uma data duas cores"},{"s":"organizador-de-controles-de-parede","nome":"Organizador de controles de parede","preco":"Sob medida","foto":"/img/organizador-controles-160.5a4b08e5.jpg","url":"/pecas/organizador-de-controles-de-parede/","tem":"organizador controles parede sob medida brindes feito para cliente cada encaixe tem controle dele"},{"s":"peca-de-reposicao","nome":"Peça de reposição","preco":"Sob medida","foto":"/img/peca-nova-160.51773dd9.jpg","url":"/pecas/peca-de-reposicao/","tem":"peca reposicao sob medida brindes quebrou original medimos imprimimos outra igual"},{"s":"vila-na-montanha","nome":"Vila na montanha com trem","preco":"Exemplo","foto":"/img/vila-160.9f72b103.jpg","url":"/pecas/vila-na-montanha/","tem":"vila montanha com trem sob medida brindes igreja castelo casinhas pinheiros sobre viaduto"},{"s":"cachorro-salsicha-porta-objetos","nome":"Cachorro salsicha porta-objetos","preco":"Exemplo","foto":"/img/salsicha-160.ec58141c.jpg","url":"/pecas/cachorro-salsicha-porta-objetos/","tem":"cachorro salsicha porta objetos sob medida brindes lombo cabem chave relogio brinco"}];
const limpo = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const LIGA = ['de', 'da', 'do', 'das', 'dos', 'com', 'para', 'pra', 'em', 'um', 'uma', 'no', 'na'];
INDICE.forEach((p) => { p.n = ' ' + limpo(p.nome); p.t = ' ' + p.tem; });
function procurar(texto) {
const todas = limpo(texto).split(' ').filter(Boolean), uteis = todas.filter((x) => x.length > 1 && !LIGA.includes(x));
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
const nomear = () => { const n = L.sacola.contar(); if (n) doc.querySelectorAll('[data-abrir-sacola]').forEach((b) => b.setAttribute('aria-label', 'Sacola ' + n + (n === 1 ? ' item' : ' itens') + ', abrir')); };
L.sacola.mudou(nomear);
nomear();
doc.addEventListener('click', (ev) => {
const b = ev.target.closest('[data-por-direto]');
if (!b) return;
const item = Object.assign(JSON.parse(b.dataset.porDireto), { qtd: 1 }), p = L.PRODUTOS[item.slug];
if (!p) return;
L.abrirGaveta(L.sacola.por(item) ? p.nome + ' na sacola.' : 'A sacola já tem ' + L.DADOS.maximo + ' de ' + p.nome + '. Acima disso tem desconto: peça o preço no WhatsApp.');
});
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
window.addEventListener('hashchange', () => { doEndereco(); arrumar(); if (filtros.getBoundingClientRect().top < 62) filtros.scrollIntoView({ block: 'start' }); });
doEndereco();
if (estado.busca) { const c = doc.getElementById('busca-campo'); if (c) c.value = estado.busca; }
arrumar();
}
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
>>>>>>>> loja-vitrine:site/js/loja.b8eb3fdc47.js
})();
