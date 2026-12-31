/* Lilla em 3D: o vaso e o chaveiro com nome, comprados direto do simulador.
   A conta do vaso é a mesma do desenho (vaso-forma.js) e a mesma do servidor, que confere tudo de novo antes de cobrar. */
(function () {
  'use strict';
  const L = window.Lilla;
  if (!L) return;
  const { PRODUTOS, sacola, reais, e, ICONE } = L, doc = document;
  const F = (() => {
    __FORMA_VASO__
    return { contaVaso, raios, raio, TAU };
  })();
  const VASO = PRODUTOS['vaso-sob-medida'], CHAVEIRO = PRODUTOS['chaveiro-com-nome'];
  const NOME_OK = /[A-Za-zÀÁÂÃÇÉÊÍÓÔÕÚÜàáâãçéêíóôõúü0-9 &.'-]/;
  const tem = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const imagem = (dentro) => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72">' + dentro + '</svg>');
  /* fundo escuro para cor clara e fundo claro para cor escura */
  const fundo = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return '<rect width="72" height="72" fill="' + (r * .3 + g * .59 + b * .11 > 125 ? '#4E1A33' : '#E4D8EC') + '"/>'; };

  /* ---------- as miniaturas, desenhadas na hora */
  const numeros = (x) => (/^\d{1,3}(-\d{1,3}){4}$/.test(x.forma) ? x.forma.split('-').map(Number) : []);
  const forma = (x) => { const [n, tw, b, m, h] = numeros(x); return { n, tw, b, m, h }; };
  function desenhoVaso(s, hex) {
    const N = 26, R = F.raios(s), r = Array.from({ length: N + 1 }, (_, i) => F.raio(R, i / N)), k = 54 / Math.max(s.h / 10, Math.max(...r) * 2);
    const p = (x, i) => (36 + x * k).toFixed(1) + ' ' + (36 + s.h / 20 * k - i / N * s.h / 10 * k).toFixed(1);
    let dobras = '';
    for (let q = 0; q < s.n; q++) for (let i = 0, liga = false; i <= N; i++) { const a = ((q + .5) / s.n + s.tw / 360 * i / N) * F.TAU, frente = Math.cos(a) > .12; if (frente) dobras += (liga ? 'L' : 'M') + p(Math.sin(a) * r[i], i); liga = frente; }
    return imagem(fundo(hex) + '<path d="M' + r.map((v, i) => p(-v, i)).join('L') + 'L' + r.map((v, i) => p(v, i)).reverse().join('L') + 'Z" fill="' + hex + '"/><path d="' + dobras + '" fill="none" stroke="#2A0A1A" stroke-opacity=".34" stroke-width="1.3" stroke-linejoin="round"/>');
  }
  const desenhoChaveiro = (nome, base, letra) => imagem(fundo(base) + '<circle cx="9.500" cy="36" r="6" fill="none" stroke="#A7A2AE" stroke-width="2"/><rect x="11" y="25" width="57" height="22" rx="5" fill="' + base + '"/><text x="41" y="41" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="14"' + (nome.length > 5 ? ' textLength="49" lengthAdjust="spacingAndGlyphs"' : '') + ' fill="' + letra + '">' + e(nome) + '</text>');

  const TIPOS = {
    vaso: {
      vale: (x) => { const v = numeros(x); return v.length === 5 && v.every((n, i) => n >= VASO.limites[i][0] && n <= VASO.limites[i][1]) && tem(VASO.cores, x.cor); },
      igual: (a, b) => a.forma === b.forma && a.cor === b.cor,
      preco: (x) => F.contaVaso(VASO.conta, forma(x)).preco * 100,
      escolhas: (x) => [forma(x).h + ' cm de altura', 'Cor: ' + VASO.cores[x.cor].nome],
      url: (x) => '/vaso/#' + x.forma + '-' + x.cor,
      foto: (x) => desenhoVaso(forma(x), VASO.cores[x.cor].hex),
      doPedido: (l) => { const v = l.opcao.id.split('-'); return { forma: v.slice(0, 5).join('-'), cor: v.slice(5).join('-') }; },
    },
    chaveiro: {
      lotes: CHAVEIRO && CHAVEIRO.tabela.map((t) => t[0]),
      vale: (x) => !!x.nome && !!TIPOS.chaveiro.lote(x) && tem(CHAVEIRO.cores, x.base) && tem(CHAVEIRO.cores, x.letra),
      igual: (a, b) => a.nome === b.nome && a.base === b.base && a.letra === b.letra,
      lote: (x) => CHAVEIRO.tabela.find((t) => t[0] === x.qtd),
      preco: (x) => TIPOS.chaveiro.lote(x)[1] / x.qtd,
      escolhas: (x) => ['Nome: ' + x.nome, 'Base na cor ' + CHAVEIRO.cores[x.base].na + ', letras na cor ' + CHAVEIRO.cores[x.letra].na],
      url: () => '/brindes/#nome',
      foto: (x) => desenhoChaveiro(x.nome || '', CHAVEIRO.cores[x.base].hex, CHAVEIRO.cores[x.letra].hex),
      doPedido: (l) => { const [base, letra] = l.opcao.id.split('/'); return { nome: l.gravar, base, letra }; },
    },
  };
  const tipo = (x) => { const p = x && PRODUTOS[x.slug]; return p && p.medida ? TIPOS[p.medida] : null; };

  /** A foto de um item, da sacola ou de um pedido. Peça comum usa a foto de sempre. */
  L.foto = (x) => {
    const t = tipo(x), p = PRODUTOS[x.slug];
    if (t) try { return t.foto(x.opcao ? t.doPedido(x) : x); } catch (erro) { /* cor que saiu do site: fica a foto parada */ }
    return p && p.foto;
  };
  if (!VASO && !CHAVEIRO) return;

  /* ---------- a sacola aprende os dois itens novos */
  const antes = Object.assign({}, sacola);
  const outros = (v, i) => v.reduce((s, x, k) => s + (k !== i && x.slug === (v[i] || {}).slug ? x.qtd : 0), 0);
  sacola.ler = () => antes.ler().filter((x) => { const t = tipo(x); return !t || t.vale(x); });
  sacola.preco = (x) => { const t = tipo(x); return t ? t.preco(x) : antes.preco(x); };
  sacola.escolhas = (x) => { const t = tipo(x); return t ? t.escolhas(x) : antes.escolhas(x); };
  const teto = (x) => PRODUTOS[x.slug].teto || L.DADOS.maximo;
  sacola.por = (item, exato) => {
    const t = tipo(item);
    if (!t) return antes.por(item, exato);
    const v = sacola.ler();
    let i = v.findIndex((x) => x.slug === item.slug && t.igual(x, item));
    if (i < 0) i = v.push({ ...item, qtd: 0 }) - 1;
    const nova = t.lotes ? item.qtd : v[i].qtd || item.qtd; /* tocar de novo em Comprar não dobra o mesmo vaso */
    if (outros(v, i) + nova > teto(item)) return false;
    v[i].qtd = nova;
    sacola.gravar(v);
    return true;
  };
  /** O chaveiro anda de lote em lote, porque o preço existe só para essas quantidades. */
  const vizinho = (v, i, passo) => { const t = tipo(v[i]), n = t.lotes[t.lotes.indexOf(v[i].qtd) + passo]; return n && outros(v, i) + n <= teto(v[i]) ? n : 0; };
  sacola.quantidade = (i, n) => {
    const v = sacola.ler(), t = tipo(v[i]);
    if (!t || !t.lotes) return antes.quantidade(i, n);
    const sobe = n > v[i].qtd, novo = vizinho(v, i, sobe ? 1 : -1);
    if (sobe && !novo) return false;
    if (novo) v[i].qtd = novo; else v.splice(i, 1);
    sacola.gravar(v);
    return true;
  };
  sacola.mensagem = (v) => {
    v = v || sacola.ler();
    const vasos = v.filter((x) => tipo(x) === TIPOS.vaso);
    return antes.mensagem(v) + (vasos.length ? '\n' + (vasos.length > 1 ? 'Os vasos' : 'O vaso') + ' em 3D:\n' + vasos.map((x) => location.origin + TIPOS.vaso.url(x)).join('\n') : '');
  };
  /** A linha do vaso e do chaveiro, na gaveta e no fechamento (loja.js chama daqui). */
  L.linhaMedida = (x, i) => {
    const p = PRODUTOS[x.slug], t = tipo(x), v = sacola.ler(), url = t.url(x), fim = t.lotes ? !vizinho(v, i, -1) : x.qtd < 2, cheio = t.lotes && !vizinho(v, i, 1);
    return '<li class="linha" data-i="' + i + '"><a class="linha__foto" href="' + url + '" tabindex="-1" aria-hidden="true"><img src="' + L.foto(x) + '" alt="" width="72" height="72"></a>'
      + '<div class="linha__meio"><a class="linha__nome" href="' + url + '">' + e(p.nome) + '</a>' + t.escolhas(x).map((c) => '<span class="linha__escolha">' + e(c) + '</span>').join('')
      + '<div class="linha__pe"><div class="qtd qtd--pequena" role="group" aria-label="Quantidade de ' + e(p.nome) + '"><button type="button" data-q="-1" aria-label="' + (fim ? 'Tirar da sacola' : t.lotes ? 'Diminuir para ' + vizinho(v, i, -1) : 'Tirar uma') + '">' + (fim ? ICONE.lixeira : ICONE.menos) + '</button><output>' + x.qtd + '</output><button type="button" data-q="1" aria-label="' + (cheio ? 'Quantidade máxima' : t.lotes ? 'Aumentar para ' + vizinho(v, i, 1) : 'Pôr mais uma') + '"' + (cheio ? ' disabled' : '') + '>' + ICONE.mais + '</button></div>'
      + '<strong class="linha__preco">' + reais(t.preco(x) * x.qtd) + '</strong></div></div></li>';
  };

  /* ---------- os botões do simulador */
  if (VASO) doc.querySelectorAll('[data-vaso-comprar]').forEach((b) => b.addEventListener('click', () => {
    const c = (b.closest('[data-vaso]').dataset.codigo || VASO.padrao).split('-');
    const deu = sacola.por({ slug: 'vaso-sob-medida', forma: c.slice(0, 5).join('-'), cor: c.slice(5).join('-'), qtd: 1 });
    L.abrirGaveta(deu ? 'Vaso na sacola.' : 'O pedido vai até ' + L.DADOS.maximo + ' vasos. Para mais, chame no WhatsApp.');
  }));

  const form = CHAVEIRO && doc.querySelector('[data-chaveiro]'), comprar = form && form.querySelector('[data-chaveiro-comprar]');
  if (comprar) {
    const campo = form.querySelector('[data-chaveiro-nome]'), dica = form.querySelector('[data-chaveiro-dica]'), normal = dica.textContent;
    const nome = () => campo.value.normalize('NFC').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim();
    const cor = (grupo) => form.querySelector('input[name="' + grupo + '"]:checked').parentNode.textContent.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const lote = () => Number(form.elements.lote.value);
    dica.id = 'chaveiro-dica'; campo.setAttribute('aria-describedby', dica.id);
    const pintar = () => { form.querySelector('[data-chaveiro-total]').textContent = reais(CHAVEIRO.tabela.find((t) => t[0] === lote())[1]); };
    const conferir = (avisar) => {
      const n = nome(), ruins = Array.from(new Set(Array.from(n).filter((c) => !NOME_OK.test(c)))), cabe = Array.from(n).length <= CHAVEIRO.maximo;
      const erro = ruins.length ? 'Não fazemos ' + ruins.slice(0, 3).join(' ') + ' no chaveiro. Use letras, números, espaço e & . \' -' : !cabe ? 'O nome vai até ' + CHAVEIRO.maximo + ' letras, contando os espaços.' : !n && avisar ? 'Escreva o nome que vai no chaveiro.' : '';
      dica.textContent = erro || normal;
      dica.classList.toggle('campo__dica--erro', !!erro);
      campo.setAttribute('aria-invalid', erro ? 'true' : 'false');
      return !erro && !!n;
    };
    campo.addEventListener('input', () => conferir());
    form.addEventListener('change', pintar);
    window.addEventListener('pageshow', () => { pintar(); if (campo.value) conferir(); });
    comprar.addEventListener('click', () => {
      if (!conferir(true)) { campo.focus(); return; }
      const deu = sacola.por({ slug: 'chaveiro-com-nome', nome: nome(), base: cor('base'), letra: cor('letra'), qtd: lote() });
      L.abrirGaveta(deu ? 'Chaveiros na sacola.' : 'O pedido vai até ' + CHAVEIRO.teto + ' chaveiros. Para mais, chame no WhatsApp.');
    });
  }
})();
