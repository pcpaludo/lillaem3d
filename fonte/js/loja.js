/* Lilla em 3D: a sacola, a escolha da peça e o frete. Vai em todas as páginas; o resto da compra está em finalizar.js e pedido.js.
   O preço que aparece aqui é só para mostrar: quem cobra é o servidor, que faz a conta de novo. */
(function () {
  'use strict';
  const doc = document, raiz = doc.documentElement;
  const DADOS = __DADOS__;
  const ICONE = __ICONES__;
  const PRODUTOS = DADOS.produtos, TESTE = DADOS.modo === 'teste';

  /* ---------- memória do navegador: pode estar bloqueada, e a loja precisa funcionar assim mesmo */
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

  /* o link de teste traz um código: celular e computador com o mesmo link veem os mesmos pedidos */
  let codigo = '';
  if (TESTE) {
    const url = new URL(location.href), dado = url.searchParams.get('teste');
    if (dado && /^[\w-]{6,40}$/.test(dado)) { memoria.por('lilla-teste', dado); url.searchParams.delete('teste'); history.replaceState(null, '', url.pathname + url.search + url.hash); }
    codigo = memoria.ler('lilla-teste');
    if (!codigo) { codigo = 't' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8); memoria.por('lilla-teste', codigo); }
  }

  /** Chama o servidor. Erro vira uma frase que pode ir para a tela, com os dados que vieram junto. */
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

  /* ---------- a sacola */
  const CHAVE = 'lilla-sacola';
  const igual = (a, b) => ['slug', 'opcao', 'nome', 'liso'].every((k) => (a[k] || '') === (b[k] || '')) && (a.selos || []).join() === (b.selos || []).join();
  const ouvintes = [];
  const sacola = {
    ler() {
      let v = [];
      try { v = JSON.parse(memoria.ler(CHAVE) || '[]'); } catch (erro) { v = []; }
      /* peça que saiu da loja ou opção que mudou some sozinha da sacola */
      return (Array.isArray(v) ? v : []).filter((x) => {
        const p = x && PRODUTOS[x.slug];
        return p && x.qtd >= 1 && (!p.opcoes || p.opcoes.some((o) => o.id === x.opcao)) && (!p.selos || (x.selos || []).every((s) => p.selos[s]));
      });
    },
    gravar(v) { memoria.por(CHAVE, JSON.stringify(v)); ouvintes.forEach((f) => f(v)); },
    /** Põe na sacola. exato: a quantidade passa a ser esta (botão Comprar), sem somar com o que já estava. */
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
    /** O que a pessoa escolheu, em texto. */
    escolhas(x) {
      const p = PRODUTOS[x.slug], s = [];
      if (p.opcoes) s.push(p.opcoes.find((o) => o.id === x.opcao).nome);
      if (x.nome) s.push('Nome: ' + x.nome);
      if (x.liso) s.push('Sem nome');
      if (x.selos) s.push('Selos: ' + x.selos.map((k) => p.selos[k]).join(', '));
      return s;
    },
    mudou(f) { ouvintes.push(f); },
    /** A sacola inteira numa mensagem, para quem prefere fechar pelo WhatsApp. */
    mensagem(v) {
      v = v || sacola.ler();
      return 'Olá! Montei este pedido no site:\n' + v.map((x) => '• ' + x.qtd + ' x ' + PRODUTOS[x.slug].nome + (sacola.escolhas(x).length ? ' (' + sacola.escolhas(x).join('; ') + ')' : '') + ', ' + reais(sacola.preco(x) * x.qtd)).join('\n') + '\nTotal sem a entrega: ' + reais(sacola.subtotal(v));
    },
  };
  /* outra aba mexeu na sacola */
  window.addEventListener('storage', (ev) => { if (ev.key === CHAVE) { const v = sacola.ler(); ouvintes.forEach((f) => f(v)); } });

  /** Uma linha da sacola, com foto, escolhas e quantidade. Serve na gaveta e na página de fechar o pedido. */
  function linha(x, i) {
    if (PRODUTOS[x.slug].medida) return window.Lilla.linhaMedida(x, i); /* vaso e chaveiro: loja-medida.js */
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

  /* ---------- a gaveta */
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

  /* ---------- CEP */
  const mascaraCep = (t) => { const n = digitos(t).slice(0, 8); return n.length > 5 ? n.slice(0, 5) + '-' + n.slice(5) : n; };
  function campoCep(campo) {
    campo.addEventListener('input', () => { const fim = campo.selectionStart === campo.value.length; const v = mascaraCep(campo.value); if (v !== campo.value) { campo.value = v; if (fim) campo.setSelectionRange(v.length, v.length); } });
    if (!campo.value && memoria.ler('lilla-cep')) campo.value = mascaraCep(memoria.ler('lilla-cep'));
  }
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  /** '2027-01-14' vira 'quinta, 14 de janeiro'. */
  const dia = (iso) => { const [a, m, d] = iso.split('-').map(Number), x = new Date(Date.UTC(a, m - 1, d)); return DIAS[x.getUTCDay()] + ', ' + d + ' de ' + MESES[m - 1]; };

  /* ---------- a página da peça */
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
      if (n > qtd && !cabe(true, n)) return;
      qtd = Math.max(1, n); dizer(''); pintar();
    });
    /** Com estoque contado pelo painel (loja-estoque.js), não deixa escolher mais do que sobrou. */
    function cabe(exato, n) {
      const sobrou = Number(form.dataset.restam), it = item();
      if (!sobrou) return true;
      const pecas = (i, q) => { const o = p.opcoes && p.opcoes.find((k) => k.id === i.opcao); return q * (o ? o.pecas : 1); };
      const ja = sacola.ler().filter((i) => i.slug === it.slug && !(exato && i.opcao === it.opcao)).reduce((s, i) => s + pecas(i, i.qtd), 0);
      if (ja + pecas(it, n || it.qtd) <= sobrou) return true;
      dizer((sobrou === 1 ? 'Resta 1' : 'Restam ' + sobrou) + (ja ? ', contando o que já está na sacola.' : '.'), true);
      return false;
    }
    function valer() {
      if (conferirNome(true)) { dizer(''); return true; }
      campo.focus();
      return false;
    }
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!valer() || !cabe(true)) return;
      if (!sacola.por(item(), true)) { dizer(maisQueOMaximo(p.nome), true); return; }
      location.href = '/finalizar/';
    });
    form.querySelector('[data-por]').addEventListener('click', () => {
      if (!valer() || !cabe(false)) return;
      if (!sacola.por(item())) { dizer(maisQueOMaximo(p.nome), true); return; }
      abrirGaveta(p.nome + ' na sacola.');
    });
    /* a barra do celular leva ao formulário; com tudo escolhido, já compra */
    const barra = doc.querySelector('[data-barra-comprar]');
    if (barra) barra.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (campo && !nome() && !(liso && liso.checked)) { form.scrollIntoView({ block: 'start', behavior: 'smooth' }); campo.focus({ preventScroll: true }); conferirNome(true); return; }
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
    });
    /* voltou com o botão do navegador: o que estava marcado continua valendo */
    window.addEventListener('pageshow', () => { if (campo) { campo.disabled = !!(liso && liso.checked); conferirNome(); } form.querySelectorAll('[name="selo"]').forEach((s) => { s.closest('.selo').querySelector('.selo__disco').innerHTML = ICONE['selo-' + s.value]; }); pintar(); });
    pintar();
    conferirNome();

    /* frete antes de comprar */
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
